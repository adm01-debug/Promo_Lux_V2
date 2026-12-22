// web-scrape-discover
// -------------------
// G3 da `docs/AUDITORIA_FIRECRAWL.md`: em vez de raspar o site inteiro para
// achar o telefone e o e-mail da empresa, baixa a home UMA vez, descobre as
// paginas de contato/equipe/carreiras/produtos e enfileira so elas no motor
// nativo (`web_scrape_queue`), que o `web-scrape-worker` ja consome.
//
// A decisao das paginas e da funcao pura `descobrirPaginas` (testada
// offline); aqui ficam auth, organizacao, rate limit e idempotencia, copiados
// do `web-scrape-enqueue` para a raspagem continuar cobrada no mesmo lugar.

import { lerTextoComTeto, TETO_HTML_BYTES } from "../_shared/leitura-com-teto.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { assertSafeOutboundUrl } from "../_shared/ssrf-guard.ts";
import {
  checkFunctionRateLimit,
  rateLimitResponseBody,
} from "../_shared/org-function-rate-limit.ts";
import {
  baixarRobots,
  descobrirPaginas,
} from "../_shared/web-scrape/discover.ts";
import { z } from "https://esm.sh/zod@3.23.8";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Cada descoberta enfileira ate `max_paginas` raspagens. Limite por hora menor
// que o do enqueue simples de proposito: uma chamada daqui vale por varias.
const LIMITE_POR_HORA = 60;

const BodySchema = z
  .object({
    url: z
      .string()
      .url()
      .refine((u) => u.startsWith("http://") || u.startsWith("https://"), {
        message: "URL deve ser http(s)",
      }),
    max_paginas: z.number().int().min(1).max(8).default(4),
    organization_id: z.string().uuid().optional(),
    // Simula sem enfileirar: devolve o que seria raspado.
    dry_run: z.boolean().default(false),
  })
  .strict();

function json(status: number, body: unknown, req?: Request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...(req ? corsPara(req) : corsPara(new Request("https://local"))),
      "Content-Type": "application/json",
    },
  });
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(s),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST")
    return json(405, { error: "method_not_allowed" }, req);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json(400, { error: "invalid_json" }, req);
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    return json(
      400,
      { error: "invalid_body", details: parsed.error.flatten() },
      req,
    );
  }
  const body = parsed.data;

  // Dois modos, como no antigo `bitrix-pull`: usuario (so a propria organizacao) e
  // cron (organizacao no corpo, porque nao ha usuario logado). A checagem de
  // servico vem antes para o cron nao cair em "missing_authorization".
  let userId: string | null = null;
  const peloCron = isCronAuthorized(req);

  if (!peloCron) {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) return json(401, { error: "missing_authorization" }, req);
    const supabase = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: authErr } = await supabase.auth.getUser();
    if (authErr || !userData.user)
      return json(401, { error: "invalid_token" }, req);
    userId = userData.user.id;
  }

  let organizationId: string | null | undefined = body.organization_id;
  if (peloCron) {
    if (!organizationId)
      return json(400, { error: "organization_id_obrigatorio_no_cron" }, req);
  } else if (organizationId) {
    // service_role ignora RLS: sem esta checagem um usuario de uma org
    // enfileiraria raspagem cobrada em outra.
    const { data: membership } = await admin
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userId!)
      .eq("organization_id", organizationId)
      .maybeSingle();
    if (!membership) return json(403, { error: "not_a_member" }, req);
  } else {
    const { data: org } = await admin
      .rpc("default_org_for_current_user")
      .single();
    const { data: memberRow } = await admin
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userId!)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    organizationId =
      (org as string | null) ??
      (memberRow as { organization_id: string } | null)?.organization_id;
  }
  if (!organizationId) return json(403, { error: "no_organization" }, req);

  if (!body.dry_run) {
    const recusa = await checkFunctionRateLimit(admin, {
      functionName: "web-scrape-discover",
      organizationId,
      userId: userId ?? undefined,
      limitPerHour: LIMITE_POR_HORA,
    });
    if (recusa) {
      return new Response(JSON.stringify(rateLimitResponseBody(recusa)), {
        status: recusa.status,
        headers: {
          ...corsPara(req),
          "Content-Type": "application/json",
          "Retry-After": recusa.retryAfter,
        },
      });
    }
  }

  // SSRF: a home vem do usuario, entao passa pelo mesmo guard do worker.
  const segura = await assertSafeOutboundUrl(body.url);
  if (!segura.safe)
    return json(400, { error: "url_insegura", reason: segura.reason }, req);

  let html: string;
  try {
    const res = await fetch(body.url, {
      headers: { "User-Agent": "lux-web-scraper", Accept: "text/html,*/*" },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok)
      return json(502, { error: "home_indisponivel", status: res.status }, req);
    const tipo = res.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml/i.test(tipo)) {
      return json(400, { error: "nao_e_html", content_type: tipo }, req);
    }
    html = (await lerTextoComTeto(res, TETO_HTML_BYTES)).texto;
  } catch (e) {
    return json(
      502,
      { error: "home_falhou", detail: (e as Error).message },
      req,
    );
  }

  const robots = await baixarRobots(new URL(body.url).origin);
  const descoberta = descobrirPaginas(body.url, html, robots, body.max_paginas);

  if (body.dry_run) {
    return json(200, { dry_run: true, ...descoberta }, req);
  }

  const traceId = crypto.randomUUID();
  const enfileiradas: Array<{
    url: string;
    grupo: string;
    task_id: string | null;
    deduplicated?: boolean;
  }> = [];
  const falhas: Array<{ url: string; motivo: string }> = [];

  for (const p of descoberta.paginas) {
    const configHash = await sha256(
      [p.url, "markdown", "", 0, 2 * 1024 * 1024].join("|"),
    );
    const { data: inserted, error: insErr } = await admin
      .from("web_scrape_queue")
      .insert({
        organization_id: organizationId,
        user_id: userId,
        url: p.url,
        formats: ["markdown"],
        extract_schema: null,
        extract_schema_hash: null,
        wait_for_ms: 0,
        max_bytes: 2 * 1024 * 1024,
        priority: 1,
        sla_seconds: 60,
        config_hash: configHash,
        trace_id: traceId,
      })
      .select("id")
      .single();

    if (insErr) {
      if ((insErr.code ?? "").startsWith("23")) {
        // Mesma idempotencia do enqueue: URL igual em queued/processing nao
        // vira segunda raspagem paga.
        const { data: existing } = await admin
          .from("web_scrape_queue")
          .select("id")
          .eq("organization_id", organizationId)
          .eq("config_hash", configHash)
          .in("status", ["queued", "processing"])
          .maybeSingle();
        if (existing) {
          enfileiradas.push({
            url: p.url,
            grupo: p.grupo,
            task_id: existing.id as string,
            deduplicated: true,
          });
          continue;
        }
      }
      falhas.push({ url: p.url, motivo: insErr.message });
      continue;
    }
    enfileiradas.push({
      url: p.url,
      grupo: p.grupo,
      task_id: (inserted as { id?: string })?.id ?? null,
    });
  }

  return json(
    202,
    {
      ok: falhas.length === 0,
      trace_id: traceId,
      home: body.url,
      encontradas: descoberta.paginas.length,
      enfileiradas,
      falhas,
    },
    req,
  );
});

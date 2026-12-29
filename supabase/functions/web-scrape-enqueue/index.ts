// web-scrape-enqueue
// ------------------
// Endpoint público (JWT obrigatório) para enfileirar uma URL no motor de
// scraping web nativo. Valida URL, resolve organization_id do usuário e
// insere em `web_scrape_queue`. Devolve { task_id, trace_id }.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoScrapeEnqueue } from "./schema.ts";
import {
  checkFunctionRateLimit,
  rateLimitResponseBody,
} from "../_shared/org-function-rate-limit.ts";
import { resolverOrganizacaoDoPedido } from "../_shared/organizacao-do-pedido.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Etapa 232: teto por hora e por organizacao. Cada tarefa enfileirada aqui
// vira raspagem paga no worker. Comecar folgado e apertar com o consumo real.
const LIMITE_POR_HORA = 300;

/**
 * Deriva SLA para uma tarefa de scrape web a partir do payload.
 * Base 30s + wait_for + 10s por MB de teto — cobre timeout do worker
 * mais o custo esperado de extração/renderização.
 */
function deriveWebSla(wait_for_ms: number, max_bytes: number): number {
  const base = 30 + Math.ceil(wait_for_ms / 1000) + Math.ceil((max_bytes / 1_000_000) * 10);
  return Math.max(30, Math.min(1200, base));
}

function json(status: number, body: unknown, req?: Request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...(req ? corsPara(req) : corsPara(new Request("https://local"))), "Content-Type": "application/json" },
  });
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" }, req);

  const authHeader = req.headers.get("authorization");
  if (!authHeader) return json(401, { error: "missing_authorization" }, req);

  const supabase = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !userData.user) return json(401, { error: "invalid_token" }, req);
  const user = userData.user;

  const validado = await validarCorpo(req, CorpoScrapeEnqueue, {
    escopo: "web-scrape-enqueue",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const body = validado.dados;

  // A organizacao ativa da tela vem no corpo: resolver pela primeira associacao
  // do usuario cobrava a raspagem da conta errada. Sem ela, mantem o default.
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  // service_role ignora RLS: a checagem de vinculo mora em
  // _shared/organizacao-do-pedido.ts (etapa E162, Q04-J2).
  const membros: ClienteDeMembros = {
    async buscarMembro(uid, orgId) {
      const { data, error } = await admin
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", uid)
        .eq("organization_id", orgId)
        .maybeSingle();
      return { organization_id: (data?.organization_id as string) ?? null, error };
    },
    async buscarPadrao(uid) {
      // Ordem de preferencia preservada: RPC da organizacao padrao primeiro,
      // primeira associacao depois.
      const { data: org, error } = await admin.rpc("default_org_for_current_user").single();
      if (!error && org) return { organization_id: org as string, error: null };
      const { data: memberRow, error: erroMembro } = await admin
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", uid)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      return { organization_id: (memberRow as { organization_id: string } | null)?.organization_id ?? null, error: erroMembro };
    },
  };
  const orgResolvida = await resolverOrganizacaoDoPedido(membros, user.id, body.organization_id);
  if (!orgResolvida.ok) {
    return json(orgResolvida.status, { error: orgResolvida.error }, req);
  }
  const organizationId = orgResolvida.organization_id;

  const recusa = await checkFunctionRateLimit(admin, {
    functionName: "web-scrape-enqueue",
    organizationId,
    userId: user.id,
    limitPerHour: LIMITE_POR_HORA,
  });
  if (recusa) {
    return new Response(JSON.stringify(rateLimitResponseBody(recusa)), {
      status: recusa.status,
      headers: { ...corsPara(req), "Content-Type": "application/json", "Retry-After": recusa.retryAfter },
    });
  }

  const extractHash = body.extract_schema
    ? await sha256(JSON.stringify(body.extract_schema))
    : null;
  const configHash = await sha256(
    [body.url, body.formats.join(","), extractHash ?? "", body.wait_for_ms, body.max_bytes].join("|"),
  );
  const traceId = crypto.randomUUID();

  const { data: inserted, error: insErr } = await admin
    .from("web_scrape_queue")
    .insert({
      organization_id: organizationId,
      user_id: user.id,
      url: body.url,
      formats: body.formats,
      extract_schema: body.extract_schema ?? null,
      extract_schema_hash: extractHash,
      wait_for_ms: body.wait_for_ms,
      max_bytes: body.max_bytes,
      priority: body.priority,
      sla_seconds: body.sla_seconds ?? deriveWebSla(body.wait_for_ms, body.max_bytes),
      config_hash: configHash,
      trace_id: traceId,
    })
    .select("id, trace_id")
    .single();

  if (insErr) {
    // idempotência: se caiu no unique parcial, devolve a task existente
    if ((insErr.code ?? "").startsWith("23")) {
      const { data: existing } = await admin
        .from("web_scrape_queue")
        .select("id, trace_id, status")
        .eq("organization_id", organizationId)
        .eq("config_hash", configHash)
        .in("status", ["queued", "processing"])
        .maybeSingle();
      if (existing) return json(200, { ...existing, deduplicated: true }, req);
    }
    return json(500, { error: "insert_failed", message: insErr.message }, req);
  }

  return json(202, { task_id: inserted.id, trace_id: inserted.trace_id }, req);
});

// Edge Function: qa-ingest-run
// Recebe payloads do CI com resultado de suites (unit/edge/e2e) e grava em qa_test_runs.
// Autenticação via header x-qa-token: aceita o segredo de plataforma QA_INGEST_TOKEN
// (quando existir) ou um token ativo em public.qa_ingest_tokens — só o hash SHA-256
// fica no banco, porque a Management API do Supabase não permite gravar segredos aqui.
// Administração dos tokens: header x-qa-action (rotate|list|revoke) com JWT de admin.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpoCompat } from "../_shared/contrato-compat.ts";
import { validarValor } from "../_shared/contrato.ts";
import {
  resolverVersao,
  type PoliticaDeVersao,
} from "../_shared/contrato-versao.ts";
import { CorpoQaIngest, CorpoRevogarToken } from "./schema.ts";
import { timingSafeEqual } from "../_shared/cron-auth.ts";
import { qaRunKey } from "../_shared/qa-run-key.ts";
import { logErro } from "../_shared/log-estruturado.ts";

/**
 * v1 = o corpo que o workflow do CI le hoje (`invalid payload` com
 * `invalidIndexes`, status 400). v2 = o formato unico, que diz o campo.
 */
const POLITICA_CONTRATO: PoliticaDeVersao = {
  suportadas: ["v1", "v2"],
  padrao: "v1",
  descontinuadas: {
    v1: {
      desde: "2026-12-25",
      sunset: "Wed, 01 Jul 2026 00:00:00 GMT",
      substituta: "v2",
      documentacao:
        "https://github.com/adm01-debug/Promo_Lux_V2/blob/main/docs/contrato-de-entrada.md",
    },
  },
};

/** `0.tests_total` -> 0. Reconstroi a lista de indices da resposta v1. */
function indicesDeFalha(fields: { field: string }[]): number[] {
  const vistos = new Set<number>();
  for (const c of fields) {
    const i = Number.parseInt(c.field.split(".")[0], 10);
    if (Number.isInteger(i)) vistos.add(i);
  }
  return [...vistos].sort((a, b) => a - b);
}

function badRequest(req: Request, msg: string, extra?: unknown) {
  return new Response(JSON.stringify({ error: msg, details: extra ?? null }), {
    status: 400,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

function unauthorized(req: Request) {
  return new Response(JSON.stringify({ error: "unauthorized" }), {
    status: 401,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

// supabase/functions não usa os tipos gerados em src/integrations/supabase/types.ts
// (ele nem lista qa_test_runs/qa_ingest_tokens), então o client fica sem schema fixo.
type SbClient = SupabaseClient;

const QA_ACTIONS = ["rotate", "list", "revoke"] as const;

function jsonResponse(req: Request, payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

/** SHA-256 em hex minúsculo — mesmo formato de `encode(sha256(x::bytea),'hex')`. */
async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Aceita um token ativo gravado no banco e registra o uso. */
async function acceptDbToken(supabase: SbClient, provided: string): Promise<boolean> {
  const tokenHash = await sha256Hex(provided);
  const { data, error } = await supabase
    .from("qa_ingest_tokens")
    .select("id")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();
  if (error) {
    logErro("qa-ingest-run", "token_lookup_falhou", { motivo: error instanceof Error ? error.message : String(error) });
    return false;
  }
  if (!data) return false;
  await supabase
    .from("qa_ingest_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);
  return true;
}

/**
 * Administração dos tokens de ingestão (rotate/list/revoke).
 * Exige JWT válido + papel `admin` em public.user_roles — a mesma fonte de verdade
 * de `public.has_role(_user_id,'admin')` usado pelas policies de RLS.
 */
async function handleTokenAdmin(action: string, req: Request, supabase: SbClient): Promise<Response> {
  if (!(QA_ACTIONS as readonly string[]).includes(action)) {
    return badRequest(req, `invalid x-qa-action (use: ${QA_ACTIONS.join(", ")})`);
  }
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return unauthorized(req);

  const { data: auth, error: authError } = await supabase.auth.getUser(jwt);
  if (authError || !auth?.user?.id) return unauthorized(req);

  const { data: roleRow, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", auth.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (roleError || !roleRow) return unauthorized(req);

  if (action === "list") {
    const { data, error } = await supabase
      .from("qa_ingest_tokens")
      .select("id, label, created_at, last_used_at, revoked_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return jsonResponse(req, { error: "list_failed", details: error.message }, 500);
    return jsonResponse(req, { ok: true, tokens: data ?? [] });
  }

  if (action === "rotate") {
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const { error } = await supabase.from("qa_ingest_tokens").insert({
      label: "CI",
      token_hash: await sha256Hex(token),
      created_by: auth.user.id,
    });
    if (error) return jsonResponse(req, { error: "insert_failed", details: error.message }, 500);
    // Devolvido em texto claro uma única vez; o banco guarda apenas o hash.
    return jsonResponse(req, { ok: true, token });
  }

  let brutoRevogar: unknown = {};
  try {
    const cru = await req.text();
    if (cru.trim() !== "") brutoRevogar = JSON.parse(cru);
  } catch {
    return jsonResponse(req, { error: "invalid json", details: null }, 400);
  }
  const revogacao = validarValor(brutoRevogar, CorpoRevogarToken, {
    escopo: "qa-ingest-run",
    headers: corsPara(req),
  });
  if (!revogacao.ok) return revogacao.resposta;
  const payload = revogacao.dados;
  let query = supabase
    .from("qa_ingest_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .is("revoked_at", null);
  if (payload.id) query = query.eq("id", payload.id);
  const { data, error } = await query.select("id");
  if (error) return jsonResponse(req, { error: "revoke_failed", details: error.message }, 500);
  return jsonResponse(req, { ok: true, revoked: data?.length ?? 0 });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405,
      headers: { ...corsPara(req), "Content-Type": "application/json" },
    });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return badRequest(req, "supabase env missing");

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
    }) as unknown as SbClient;

  const action = req.headers.get("x-qa-action");
  if (action) return await handleTokenAdmin(action, req, supabase);

  const provided = req.headers.get("x-qa-token");
  if (!provided) return unauthorized(req);

  const expected = Deno.env.get("QA_INGEST_TOKEN");
  const authorized = !!expected && timingSafeEqual(provided, expected)
    ? true
    : await acceptDbToken(supabase, provided);
  if (!authorized) return unauthorized(req);

  const versao = resolverVersao(req, POLITICA_CONTRATO, {
    escopo: "qa-ingest-run",
    headers: corsPara(req),
  });
  if (!versao.ok) return versao.resposta;

  const validacao = await validarCorpoCompat(req, CorpoQaIngest, {
    versao: versao.versao,
    politica: POLITICA_CONTRATO,
    escopo: "qa-ingest-run",
    headers: corsPara(req),
    // v1: mesmo corpo de antes — so os indices das execucoes recusadas.
    legado: (fields) => ({
      status: 400,
      body: {
        error: "invalid payload",
        details: { invalidIndexes: indicesDeFalha(fields) },
      },
    }),
    legadoJsonInvalido: () => ({
      status: 400,
      body: { error: "invalid json", details: null },
    }),
  });
  if (!validacao.ok) return validacao.resposta;

  const runs = validacao.dados;
  const rows = runs.map((r) => ({
    round: r.round ?? null,
    kind: r.kind,
    suite: r.suite ?? null,
    tests_total: r.tests_total,
    tests_passed: r.tests_passed,
    tests_failed: r.tests_failed,
    tests_skipped: r.tests_skipped ?? 0,
    duration_ms: r.duration_ms,
    coverage_pct: r.coverage_pct ?? null,
    commit_sha: r.commit_sha ?? null,
    branch: r.branch ?? null,
    metadata: r.metadata ?? {},
    run_key: qaRunKey(r),
  }));

  // Duas linhas com a MESMA chave no mesmo corpo quebrariam o ON CONFLICT
  // ("cannot affect row a second time"): vale a ultima.
  const porChave = new Map<string, number>();
  const unicas: typeof rows = [];
  for (const row of rows) {
    const existente = row.run_key === null ? undefined : porChave.get(row.run_key);
    if (existente === undefined) {
      if (row.run_key !== null) porChave.set(row.run_key, unicas.length);
      unicas.push(row);
    } else {
      unicas[existente] = row;
    }
  }

  const { data, error } = await supabase
    .from("qa_test_runs")
    .upsert(unicas, { onConflict: "run_key" })
    .select("id");
  if (error) {
    // Mensagem crua do Postgres (nome de tabela, coluna, restricao) nao vai
    // para quem chama: fica so no log da function.
    logErro("qa-ingest-run", "insert_falhou", { motivo: error instanceof Error ? error.message : String(error) });
    return new Response(JSON.stringify({ error: "insert_failed" }), {
      status: 500,
      headers: { ...corsPara(req), "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ ok: true, inserted: data?.length ?? 0 }), {
    status: 200,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
});

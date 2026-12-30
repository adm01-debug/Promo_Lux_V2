/**
 * Vault Cookie Health
 * ============================================================
 * Executada diariamente (cron 09:00 UTC) ou manualmente por admin.
 * Fluxo:
 *   1. Consulta o vault self-hosted em `cookies_config` via anon key.
 *   2. Persiste um snapshot por serviço (lusha/leadcontact/linkedin).
 *   3. Avalia regras de alerta (RPC) que criam notificações para admins.
 *
 * Retorna contadores agregados — sem valores de cookies.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import { autorizarCronOuAdmin } from "../_shared/acesso-cron-ou-admin.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

type Servico = "lusha" | "leadcontact" | "linkedin";
const SERVICES: Servico[] = ["lusha", "leadcontact", "linkedin"];

interface VaultRow {
  servico: Servico;
  is_healthy: boolean | null;
  health_status: string | null;
  expires_at: string | null;
}

interface SnapshotPayload {
  servico: Servico;
  is_healthy: boolean | null;
  health_status: string | null;
  expires_at: string | null;
  vault_available: boolean;
  error_message: string | null;
}

function log(level: "info" | "warn" | "error", msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    function: "vault-cookie-health",
    level,
    msg,
    ts: new Date().toISOString(),
    ...fields,
  });
  if (level === "error") console.error(line);
  else console.info(line);
}

async function fetchVault(requestId: string): Promise<
  { available: true; rows: VaultRow[] } | { available: false; error: string }
> {
  const externalUrl =
    Deno.env.get("SUPABASE_EXTERNAL_URL") ?? "https://supabase.atomicabr.com.br";
  const externalKey =
    Deno.env.get("EXTERNAL_VAULT_ANON_KEY") ??
    Deno.env.get("SUPABASE_EXTERNAL_ANON_KEY");

  if (!externalKey) {
    return { available: false, error: "EXTERNAL_VAULT_ANON_KEY ausente" };
  }

  const url =
    `${externalUrl}/rest/v1/cookies_config` +
    `?servico=in.(lusha,leadcontact,linkedin)` +
    `&select=servico,is_healthy,health_status,expires_at`;

  try {
    const res = await fetch(url, {
      headers: { apikey: externalKey, Authorization: `Bearer ${externalKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      // Nao gravar o corpo cru: qualquer credencial ou dado sensivel que o
      // servico devolva iria para vault_cookie_snapshots.error_message, que
      // e lido por qualquer usuario autenticado.
      log("error", "vault_http_error", { request_id: requestId, status: res.status });
      return { available: false, error: `vault HTTP ${res.status}` };
    }
    const rows = (await res.json()) as VaultRow[];
    return { available: true, rows };
  } catch (err) {
    const msg = (err as Error)?.message ?? "erro desconhecido";
    log("error", "vault_fetch_failed", { request_id: requestId, error: msg });
    return { available: false, error: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsPara(req) });
  }

  // A-086: o botao "checar agora" do painel de cookies chama esta rota com o JWT
  // de quem clicou. Com o gate so de cron, a checagem manual devolvia 401 em
  // 100% dos cliques. Agora o agendador continua entrando pelo mesmo caminho e
  // uma pessoa entra se for administradora de alguma organizacao (o painel ja
  // vive na area administrativa do Monitoramento).
  const clienteDoUsuario = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "",
    {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    },
  );
  const acesso = await autorizarCronOuAdmin({
    ehCron: () => isCronAuthorized(req),
    usuarioDoToken: async () => {
      const { data, error } = await clienteDoUsuario.auth.getUser();
      return error || !data?.user ? null : { id: data.user.id };
    },
    orgsAdministradas: async (userId) => {
      const { data, error } = await clienteDoUsuario
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", userId)
        .eq("role", "admin");
      if (error) return [];
      return [...new Set((data ?? []).map((r) => r.organization_id as string))];
    },
  });
  if (acesso.tipo === "negado") {
    return new Response(JSON.stringify({ ok: false, error: acesso.erro }), { status: acesso.status, headers: { ...corsPara(req), "Content-Type": "application/json" } });
  }


  const requestId = crypto.randomUUID();
  const startedAt = Date.now();

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!SUPABASE_URL || !SERVICE_KEY) {
    log("error", "missing_env", { request_id: requestId });
    return new Response(JSON.stringify({ error: "server_misconfigured" }), {
      status: 500,
      headers: { ...corsPara(req), "Content-Type": "application/json" },
    });
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Fetch vault
  const vault = await fetchVault(requestId);

  // 2. Monta payload de snapshots
  let snapshots: SnapshotPayload[];
  if (vault.available) {
    const byServico = new Map<Servico, VaultRow>();
    for (const r of vault.rows) {
      if (SERVICES.includes(r.servico)) byServico.set(r.servico, r);
    }
    snapshots = SERVICES.map((s) => {
      const r = byServico.get(s);
      if (!r) {
        return {
          servico: s,
          is_healthy: null,
          health_status: null,
          expires_at: null,
          vault_available: false,
          error_message: "servico_ausente_no_vault",
        };
      }
      return {
        servico: s,
        is_healthy: r.is_healthy,
        health_status: r.health_status,
        expires_at: r.expires_at,
        vault_available: true,
        error_message: null,
      };
    });
  } else {
    snapshots = SERVICES.map((s) => ({
      servico: s,
      is_healthy: null,
      health_status: null,
      expires_at: null,
      vault_available: false,
      error_message: vault.error,
    }));
  }

  // 3. Persistir snapshots
  const { data: inserted, error: recErr } = await admin.rpc(
    "record_vault_cookie_snapshots",
    {
      _payload: snapshots.map((s) => ({
        servico: s.servico,
        is_healthy: s.is_healthy === null ? "" : String(s.is_healthy),
        health_status: s.health_status ?? "",
        expires_at: s.expires_at ?? "",
        vault_available: String(s.vault_available),
        error_message: s.error_message ?? "",
      })),
    },
  );
  if (recErr) {
    log("error", "record_failed", { request_id: requestId, error: recErr.message });
    return respostaDeErro({
      status: 500, codigo: "record_snapshots_failed",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: recErr.message, escopo: "vault-cookie-health",
    });;
  }

  // 4. Avaliar e disparar alertas
  const { data: triggered, error: evalErr } = await admin.rpc(
    "evaluate_vault_cookie_alerts",
  );
  if (evalErr) {
    log("error", "evaluate_failed", { request_id: requestId, error: evalErr.message });
    return respostaDeErro({
      status: 500, codigo: "evaluate_alerts_failed",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: evalErr.message, escopo: "vault-cookie-health",
    });;
  }

  const durationMs = Date.now() - startedAt;
  log("info", "done", {
    request_id: requestId,
    vault_available: vault.available,
    snapshots_recorded: inserted ?? 0,
    alerts_triggered: triggered ?? 0,
    duration_ms: durationMs,
  });

  return new Response(
    JSON.stringify({
      ok: true,
      request_id: requestId,
      vault_available: vault.available,
      snapshots_recorded: inserted ?? 0,
      alerts_triggered: triggered ?? 0,
      duration_ms: durationMs,
    }),
    { status: 200, headers: { ...corsPara(req), "Content-Type": "application/json" } },
  );
});

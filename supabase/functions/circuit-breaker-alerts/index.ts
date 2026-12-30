/**
 * Circuit Breaker Alerts
 * ============================================================
 * Executada periodicamente (cron a cada 5 min) ou manualmente por um admin.
 * A cada ciclo:
 *   1. Captura um snapshot do estado atual de todos os disjuntores em
 *      `public.circuit_breakers` (para métricas históricas).
 *   2. Avalia `circuit_breaker_alert_settings` e notifica admins quando um
 *      disjuntor abre, entra em meio-aberto, ou ultrapassa o limiar de
 *      falhas consecutivas — respeitando cooldown por serviço.
 *
 * Toda a lógica de autorização vive nas RPCs SECURITY DEFINER; esta função
 * apenas orquestra e retorna contadores agregados (sem PII).
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

interface LogFields {
  [k: string]: unknown;
}

function log(level: "info" | "warn" | "error", msg: string, fields: LogFields = {}) {
  const line = JSON.stringify({
    function: "circuit-breaker-alerts",
    level,
    msg,
    ts: new Date().toISOString(),
    ...fields,
  });
  if (level === "error") console.error(line);
  else console.info(line);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsPara(req) });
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

  // Rodada #27: gate de service_role para cron-only.
  if (!isCronAuthorized(req)) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { ...corsPara(req), "Content-Type": "application/json" },
    });
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: captured, error: capErr } = await admin.rpc(
      "capture_circuit_breaker_snapshots",
    );
    if (capErr) {
      log("error", "capture_failed", { request_id: requestId, error: capErr.message });
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: capErr.message, escopo: "circuit-breaker-alerts",
      });;
    }

    const { data: alerts, error: evalErr } = await admin.rpc(
      "evaluate_circuit_breaker_alerts",
    );
    if (evalErr) {
      log("error", "evaluate_failed", { request_id: requestId, error: evalErr.message });
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: evalErr.message, escopo: "circuit-breaker-alerts",
      });;
    }

    log("info", "done", {
      request_id: requestId,
      snapshots_captured: captured ?? 0,
      alerts_triggered: alerts ?? 0,
      duration_ms: Date.now() - startedAt,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        request_id: requestId,
        snapshots_captured: captured ?? 0,
        alerts_triggered: alerts ?? 0,
      }),
      {
        status: 200,
        headers: { ...corsPara(req), "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log("error", "unhandled", { request_id: requestId, error: msg });
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsPara(req), "Content-Type": "application/json" },
    });
  }
});

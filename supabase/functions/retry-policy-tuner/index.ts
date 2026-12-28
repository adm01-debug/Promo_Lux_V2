// Auto-tuner de política de retry — cron diário.
// Rodada #17: agora processa dois motores em uma execução — `scrape` (fila
// legada) e `web` (motor de scrape web nativo). Cada motor gera um advisory
// independente em `retry_policy_advisories.queue_kind`.
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import { decidirRecomendacao, type Policy } from "./simulacao.ts";

const CURRENT_BY_KIND: Record<"scrape" | "web", Policy> = {
  scrape: { maxAttempts: 6, baseDelaySecs: 5, maxDelaySecs: 300, jitterPct: 0.2 },
  web: { maxAttempts: 4, baseDelaySecs: 20, maxDelaySecs: 240, jitterPct: 0.35 },
};

async function observedFailureRate(
  supa: SupabaseClient,
  kind: "scrape" | "web",
): Promise<{ sampleSize: number; failureRate: number }> {
  if (kind === "scrape") {
    const { data } = await supa
      .from("automation_execution_logs")
      .select("status")
      .gte("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
      .in("phase", ["execute", "retry"])
      .limit(5000);
    const sample = data ?? [];
    const failures = sample.filter((r: { status: string }) => ["failed", "timeout", "error"].includes(r.status)).length;
    return { sampleSize: sample.length, failureRate: sample.length ? failures / sample.length : 0 };
  }

  // web: contar tarefas concluídas vs falhas na fila web nas últimas 24h.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data } = await supa
    .from("web_scrape_queue")
    .select("status")
    .gte("updated_at", since)
    .in("status", ["succeeded", "failed", "dead"])
    .limit(5000);
  const sample = data ?? [];
  const failures = sample.filter((r: { status: string }) => r.status === "failed" || r.status === "dead").length;
  return { sampleSize: sample.length, failureRate: sample.length ? failures / sample.length : 0 };
}

async function tuneKind(supa: SupabaseClient, kind: "scrape" | "web") {
  const current = CURRENT_BY_KIND[kind];
  const { sampleSize, failureRate } = await observedFailureRate(supa, kind);
  // Regra de amostra/ganho/significancia em simulacao.ts — etapa E162, A-127.
  const rec = decidirRecomendacao(current, { sampleSize, failureRate });
  if (rec.decidir === "amostra_insuficiente") {
    return { kind, skipped: "insufficient_sample", sample: sampleSize };
  }
  if (rec.decidir === "sem_melhora") {
    return { kind, no_improvement: true, current_rate: rec.taxa_atual, sample: sampleSize };
  }

  const { data: adv, error } = await supa
    .from("retry_policy_advisories")
    .insert({
      queue_kind: kind,
      current_policy: current,
      candidate_policy: rec.policy,
      observed_success_rate: rec.taxa_atual,
      candidate_success_rate: rec.taxa_candidata,
      candidate_dlq_rate: 1 - rec.taxa_candidata,
      improvement_pp: rec.ganho_pp,
      confidence: 1 - rec.p_valor,
      sample_size: sampleSize,
    })
    .select()
    .single();
  if (error) throw new Error(`insert_advisory_${kind}: ${error.message}`);
  return { kind, advisory_id: (adv as { id: string }).id, improvement_pp: rec.ganho_pp };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  // Rodada #27: gate de service_role para cron-only.
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!isCronAuthorized(req)) {
    return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const supa = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);


    const results = await Promise.all([tuneKind(supa, "scrape"), tuneKind(supa, "web")]);
    return new Response(JSON.stringify({ ok: true, results }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});

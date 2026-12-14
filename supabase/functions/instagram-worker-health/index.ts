/**
 * instagram-worker-health — status operacional do motor Instagram.
 *
 * Retorna:
 *  - apify_mock_mode: se o modo mock está ativo
 *  - fault_config:    APIFY_MOCK_FAULTS parseado (por actor / wildcard)
 *  - counters:        runs iniciadas/sucesso/falha, datasets/items servidos, faults injetados
 *  - by_actor:        agregados por actorId
 *  - by_fault:        agregados por tipo de falha
 *  - last_errors:     últimos 20 erros do mock (stage, actor, kind, mensagem)
 *  - queue:           snapshot da fila (queued/running/succeeded/failed/dead) por status
 *  - recent_dlq:      últimos 10 registros do dead-letter
 *
 * IMPORTANTE: os counters do mock são in-memory por instância de Edge Function.
 * Runtime recicla o isolate periodicamente — trate como métricas do "último ciclo".
 * Autenticação: requer service_role (rota administrativa).
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";
import { getMockStats } from "../_shared/apify-gateway.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function json(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  // Item 17 do mapa: `corsPara(req)` devolve a origem exata da lista, em vez do
  // curinga `*` do SDK, que deixava qualquer site chamar a rota administrativa.
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "GET") return json(req, 405, { error: "method_not_allowed" });

  // Etapa 146: o gate passa a ser `isCronAuthorized` (_shared/cron-auth.ts),
  // que compara em tempo constante e aceita `CRON_SERVICE_KEY`. A comparacao
  // anterior era `token === SUPABASE_SERVICE_ROLE_KEY`, e o proprio
  // cron-auth.ts registra que esse valor em runtime nao corresponde a nenhuma
  // chave listavel do projeto -- ou seja, a rota recusava 401 para todo mundo,
  // inclusive para o agendamento.
  if (!isCronAuthorized(req)) {
    return json(req, 401, { error: "unauthorized", hint: "service_role required" });
  }

  const mock = getMockStats();
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

  // Snapshot da fila por status (últimas 24h para nao carregar tudo)
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: queueRows, error: qErr } = await admin
    .from("instagram_scrape_queue")
    .select("status")
    .gte("created_at", since);

  const queueByStatus: Record<string, number> = {};
  if (!qErr && queueRows) {
    for (const row of queueRows) {
      const s = (row as { status: string }).status;
      queueByStatus[s] = (queueByStatus[s] ?? 0) + 1;
    }
  }

  const { data: dlq } = await admin
    .from("instagram_scrape_dead_letter")
    .select("id, target_type, target_value, last_error, created_at")
    .order("created_at", { ascending: false })
    .limit(10);

  return json(req, 200, {
    ok: true,
    timestamp: new Date().toISOString(),
    apify_mock_mode: mock.mock_mode,
    fault_config: mock.fault_config,
    counters: mock.counters,
    by_actor: mock.by_actor,
    by_fault: mock.by_fault,
    last_errors: mock.last_errors,
    queue: {
      window_hours: 24,
      by_status: queueByStatus,
      total: queueRows?.length ?? 0,
      error: qErr?.message ?? null,
    },
    recent_dlq: dlq ?? [],
  });
});

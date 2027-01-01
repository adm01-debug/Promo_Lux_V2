// Alertas proativos de DLQ — cron a cada 15 min.
// Cada `queue_kind` tem settings/history independentes na chave
// (organization_id, queue_kind) e cooldown próprio.
//
// Etapa 172 (G17-4): a lista de filas era escrita à mão (`"scrape"` e `"web"`),
// e a fila morta do Instagram — que consome API paga — não gerava alerta
// nenhum. Agora a lista vem de `dlq_alert_settings`: a fila entra no alerta no
// momento em que tem configuração ligada, sem novo deploy desta função.
// Snapshots: 'scrape' tem cron próprio (`capture_dlq_health_snapshots`); as
// demais são capturadas aqui, antes da avaliação, pelas RPC de SNAPSHOT_RPC.
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";

type QueueKind = string;

// Fila -> RPC que grava o snapshot fresco em `dlq_health_snapshots`.
// 'scrape' fica de fora de propósito: `capture_dlq_health_snapshots` já roda
// em cron próprio. Fila sem entrada aqui é avaliada com o snapshot que existir.
const SNAPSHOT_RPC: Record<string, string> = {
  web: "capture_web_dlq_health_snapshots",
  instagram: "capture_instagram_dlq_health_snapshots",
};

const KIND_LABEL: Record<string, string> = {
  scrape: "DLQ crítica",
  web: "DLQ web crítica",
  instagram: "DLQ Instagram crítica",
};

/** Filas a avaliar: as que têm configuração de alerta ligada no banco. */
async function activeKinds(supa: SupabaseClient): Promise<QueueKind[]> {
  const { data, error } = await supa
    .from("dlq_alert_settings")
    .select("queue_kind")
    .eq("enabled", true);
  if (error) throw new Error(`queue_kinds_query_failed: ${error.message}`);
  const kinds = new Set<string>();
  for (const r of (data ?? []) as { queue_kind: string }[]) {
    if (r.queue_kind) kinds.add(r.queue_kind);
  }
  return [...kinds].sort();
}

interface Setting {
  organization_id: string;
  queue_kind: QueueKind;
  pending_critical: number;
  consecutive: number;
  cooldown_hours: number;
  enabled: boolean;
}

async function processKind(supa: SupabaseClient, kind: QueueKind): Promise<number> {
  const { data: settings } = await supa
    .from("dlq_alert_settings")
    .select("*")
    .eq("enabled", true)
    .eq("queue_kind", kind);

  let triggered = 0;
  for (const s of (settings ?? []) as Setting[]) {
    const consecutive = s.consecutive ?? 3;
    const { data: snap } = await supa
      .from("dlq_health_snapshots")
      .select("pending_items,captured_at")
      .eq("organization_id", s.organization_id)
      .eq("queue_kind", kind)
      .order("captured_at", { ascending: false })
      .limit(consecutive);
    if (!snap || snap.length < consecutive) continue;

    const critical = s.pending_critical ?? 100;
    const allBreach = snap.every((r: { pending_items: number | null }) => (r.pending_items ?? 0) >= critical);
    if (!allBreach) continue;

    const { data: last } = await supa
      .from("dlq_alert_history")
      .select("triggered_at")
      .eq("organization_id", s.organization_id)
      .eq("queue_kind", kind)
      .order("triggered_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const cooldownMs = (s.cooldown_hours ?? 6) * 3600_000;
    if (last && new Date((last as { triggered_at: string }).triggered_at).getTime() > Date.now() - cooldownMs) continue;

    const topPending = (snap[0] as { pending_items: number }).pending_items;

    await supa.from("dlq_alert_history").insert({
      organization_id: s.organization_id,
      queue_kind: kind,
      pending_items: topPending,
      pending_critical: critical,
      consecutive,
    });

    const { data: admins } = await supa
      .from("organization_members")
      .select("user_id")
      .eq("organization_id", s.organization_id)
      .eq("role", "admin");

    const kindLabel = KIND_LABEL[kind] ?? `DLQ crítica (${kind})`;
    for (const a of (admins ?? []) as { user_id: string }[]) {
      await supa.from("notifications").insert({
        user_id: a.user_id,
        organization_id: s.organization_id,
        type: "system",
        title: kindLabel,
        message: `A fila de dead-letter (${kind}) acumulou ${topPending} itens pendentes acima do limite (${critical}).`,
        metadata: { organization_id: s.organization_id, queue_kind: kind, pending_items: topPending },
      });
    }
    triggered++;
  }
  return triggered;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  // Rodada #27: gate cron-only — sem isso, qualquer portador da anon
  // key pública podia invocar a cron sob demanda (spam de notificações,
  // poluição de dlq_alert_history).
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!isCronAuthorized(req)) {
    return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const supa = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);

    // Snapshot fresco de cada fila, independente de existir alerta
    // configurado: a serie historica de `dlq_health_snapshots` alimenta o
    // painel de saude da DLQ, nao so o alerta. Best-effort — sem snapshot a
    // avaliacao apenas nao encontra historico suficiente e nao dispara.
    for (const rpc of Object.values(SNAPSHOT_RPC)) {
      try {
        await supa.rpc(rpc);
      } catch (_e) { /* snapshot best-effort */ }
    }

    const kinds = await activeKinds(supa);
    const byKind: Record<string, number> = {};
    let total = 0;

    for (const kind of kinds) {
      const triggered = await processKind(supa, kind);
      byKind[kind] = triggered;
      total += triggered;
    }

    return new Response(
      JSON.stringify({ ok: true, triggered: total, by_kind: byKind }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (e) {
    logErro("dlq-alerts", "consulta_falhou", { detalheInterno: (e as Error).message }, req);
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (e as Error).message ?? "internal_error", escopo: "dlq-alerts",
    });;
  }
});

// SLA Auto-Tune — cron diário.
// Executa `auto_tune_queue_slas()` para reajustar o SLA padrão de enfileiramento
// de cada fila (scrape/web/instagram) quando o desvio entre o prazo configurado
// e a recomendação (p95 × 1,3) ultrapassa a tolerância. Filas com `auto_tune=false`
// são ignoradas. Toda alteração é registrada em `queue_sla_history` pelo trigger.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { validarCorpo } from "../_shared/contrato.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { CorpoAutoTune } from "./schema.ts";

interface TuneRow {
  queue_kind: string;
  old_sla_seconds: number;
  new_sla_seconds: number;
  applied: boolean;
  reason: string | null;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const authorized = isCronAuthorized(req);
  if (!authorized) {
    return respostaDeErro({
      status: 401, codigo: "nao_autorizado", mensagem: "unauthorized",
      headers: corsPara(req), escopo: "sla-auto-tune",
    });
  }

  const correlationId = crypto.randomUUID();

  try {
    const r = await validarCorpo(req, CorpoAutoTune, {
      escopo: "sla-auto-tune",
      corpoVazioComoObjeto: true,
    });
    if (!r.ok) return r.resposta;
    const body = r.dados;

    const hours = body.hours;
    const minDriftPct = body.min_drift_pct;

    const supa = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);

    const { data, error } = await supa.rpc("auto_tune_queue_slas", {
      p_hours: hours,
      p_min_drift_pct: minDriftPct,
    });
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as TuneRow[];
    const applied = rows.filter((r) => r.applied);

    // Log auditável de toda execução (aplicada ou bloqueada) por fila.
    if (rows.length > 0) {
      const { error: logError } = await supa.from("sla_autotune_runs").insert(
        rows.map((r) => ({
          queue_kind: r.queue_kind,
          old_sla_seconds: r.old_sla_seconds ?? null,
          new_sla_seconds: r.new_sla_seconds ?? null,
          applied: Boolean(r.applied),
          reason: r.reason ?? null,
        })),
      );
      if (logError) logErro("sla-auto-tune", "registro_falhou", { correlation_id: correlationId, detalheInterno: logError.message }, req);
    }

    // Filas bloqueadas por amostra insuficiente há N execuções consecutivas.
    const blockedThreshold = body.blocked_threshold;
    const { data: streaks } = await supa.rpc("sla_autotune_blocked_streaks");
    const blocked = ((streaks ?? []) as Array<{ queue_kind: string; blocked_runs: number; blocked_days: number }>)
      .filter((s) => Number(s.blocked_runs) >= blockedThreshold);

    const notices: string[] = [];
    if (applied.length > 0) {
      notices.push(
        "Reajuste: " +
          applied.map((r) => `${r.queue_kind}: ${r.old_sla_seconds}s → ${r.new_sla_seconds}s`).join(" · "),
      );
    }
    if (blocked.length > 0) {
      notices.push(
        "Auto-ajuste bloqueado por amostra insuficiente: " +
          blocked.map((b) => `${b.queue_kind} (${b.blocked_runs} execuções / ${b.blocked_days} dias)`).join(" · "),
      );
    }

    if (notices.length > 0) {
      const { data: admins } = await supa
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      const summary = notices.join(" | ");

      const uniqueUsers = Array.from(
        new Set((admins ?? []).map((a: { user_id: string }) => a.user_id)),
      );

      for (const userId of uniqueUsers) {
        // `organization_id` é NOT NULL e seu default depende de auth.uid(),
        // que é nulo no contexto service_role — resolvemos explicitamente.
        const { data: membership } = await supa
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (!membership?.organization_id) continue;

        await supa.from("notifications").insert({
          user_id: userId,
          organization_id: membership.organization_id,
          type: "system",
          title:
            applied.length > 0
              ? "SLA padrão reajustado automaticamente"
              : "Auto-ajuste de SLA bloqueado",
          message: summary,
          metadata: {
            source: "sla-auto-tune",
            correlation_id: correlationId,
            changes: applied,
            blocked,
          },
        });
      }
    }


    return json(200, {
      ok: true,
      correlation_id: correlationId,
      hours,
      min_drift_pct: minDriftPct,
      applied_count: applied.length,
      results: rows,
    });
  } catch (err) {
    logErro("sla-auto-tune", "falhou", { correlation_id: correlationId, detalheInterno: err instanceof Error ? err.message : String(err) }, req);
    return json(500, {
      ok: false,
      correlation_id: correlationId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

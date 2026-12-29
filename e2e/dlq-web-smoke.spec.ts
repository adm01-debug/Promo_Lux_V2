/**
 * Rodada #24 — Smoke test do ciclo DLQ web
 * Injeta URL sabidamente inválida na web_scrape_queue, aciona o
 * web-scrape-worker até ela cair na DLQ, confirma snapshot e valida
 * replay_web_dead_letter_batch.
 *
 * Roda contra o Supabase local do job `rls-tests` (edge-tests-daily.yml), com a
 * organização criada por scripts/ci/seed-e2e-local.mjs. O usuário de
 * E2E_TEST_EMAIL precisa ser administrador dessa organização.
 */
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { sessaoPorCredencialDeServidor } from "./helpers/supabase";

const URL = process.env.VITE_SUPABASE_URL ?? "";
const SR  = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ORG = process.env.SMOKE_TEST_ORG_ID ?? "";

test.describe("DLQ web — smoke", () => {
  const email = process.env.E2E_TEST_EMAIL ?? "";
  const password = process.env.E2E_TEST_PASSWORD ?? "";
  test.skip(
    !URL || !SR || !ORG || !email || !password,
    "requer VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SMOKE_TEST_ORG_ID e E2E_TEST_EMAIL/E2E_TEST_PASSWORD",
  );

  test("ciclo enqueue → DLQ → snapshot → replay", async () => {
    const supa = createClient(URL, SR, { auth: { persistSession: false } });
    const badUrl = `https://this-domain-does-not-exist-${Date.now()}.invalid/`;

    // A fila exige user_id e o replay exige auth.uid() (administrador da
    // organização), então autentica o usuário de teste antes de tudo.
    const userClient = createClient(URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? "", {
      auth: { persistSession: false },
    });
    // A-021 (etapa 28): com o CAPTCHA ligado no Supabase Auth, o login pela
    // chave publica e recusado sem o comprovante da tela. A sessao vem da
    // credencial de servidor (mesmo caminho de supabase/functions/rls-tests).
    const sessao = await sessaoPorCredencialDeServidor({ email, password });
    if (sessao) {
      const { error: setErr } = await userClient.auth.setSession(sessao);
      expect(setErr, setErr?.message).toBeNull();
    } else {
      const { error: signErr } = await userClient.auth.signInWithPassword({ email, password });
      expect(signErr, signErr?.message).toBeNull();
    }
    const { data: auth } = await userClient.auth.getUser();

    // 1) Enqueue
    const { data: enq, error: enqErr } = await supa
      .from("web_scrape_queue")
      .insert({
        organization_id: ORG,
        user_id: auth.user!.id,
        config_hash: `e2e-dlq-web-${Date.now()}`,
        url: badUrl,
        formats: ["markdown"],
        max_attempts: 1, // força cair na DLQ na 1ª falha
        next_run_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    expect(enqErr).toBeNull();
    const taskId = enq!.id as string;

    // 2) Aciona o worker (no banco local não há cron) até a tarefa chegar à DLQ
    let dlqRow: { id: string } | null = null;
    for (let i = 0; i < 10; i++) {
      const res = await fetch(`${URL}/functions/v1/web-scrape-worker`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SR}`, apikey: SR },
      });
      const body = await res.text();
      expect(res.ok, `worker HTTP ${res.status}: ${body}`).toBeTruthy();
      expect(body, "flag web_scrape_enabled desligada").not.toContain('"disabled":true');

      const { data } = await supa
        .from("web_scrape_dead_letter")
        .select("id, original_task_id")
        .eq("original_task_id", taskId)
        .maybeSingle();
      if (data) { dlqRow = data as { id: string }; break; }
      await new Promise((r) => setTimeout(r, 3000));
    }
    expect(dlqRow, "tarefa não chegou à DLQ web").not.toBeNull();

    // 3) Snapshot fresco
    await supa.rpc("capture_web_dlq_health_snapshots");
    const { data: snap } = await supa
      .from("dlq_health_snapshots")
      .select("pending_items")
      .eq("organization_id", ORG)
      .eq("queue_kind", "web")
      .order("captured_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    expect(snap, "snapshot da DLQ web não capturado").not.toBeNull();

    // 4) Replay — reenfileira e marca replayed_at. Assinatura atual:
    //      replay_web_dead_letter_batch(p_organization_id, p_dlq_ids, p_limit,
    //                                   p_actor, p_reason) returns jsonb
    //    Sem p_actor ela usa auth.uid(), então vai com o JWT do usuário.
    const { data: replayed, error: replayErr } = await userClient.rpc("replay_web_dead_letter_batch", {
      p_organization_id: ORG,
      p_limit: 10,
    });
    expect(replayErr, replayErr?.message).toBeNull();
    expect((replayed as { replayed_count: number }).replayed_count).toBeGreaterThanOrEqual(1);

    const { data: dlqAfter } = await supa
      .from("web_scrape_dead_letter")
      .select("replayed_at")
      .eq("id", dlqRow!.id)
      .single();
    expect(dlqAfter?.replayed_at).not.toBeNull();
  });
});

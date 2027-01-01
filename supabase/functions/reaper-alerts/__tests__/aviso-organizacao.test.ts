// E111 / A-032: as rotinas de alerta gravam o aviso do sino com o
// `organization_id` do administrador. A coluna e NOT NULL e o padrao depende de
// `auth.uid()`, que e nulo no cron; sem a organizacao o INSERT falhava e o
// administrador nunca era avisado.
import { describe, expect, it } from "vitest";
import { carregarEdge, pedidoDoCron } from "../../_shared/__tests__/_shims/edge";

const ORG = "11111111-1111-4111-8111-111111111111";
const HORA = 3_600_000;

describe("reaper-alerts: aviso do sino com a organizacao do admin (E111)", () => {
  it("grava o aviso com a organizacao resolvida e pula admin sem organizacao", async () => {
    const { handler, banco } = await carregarEdge(() => import("../index.ts"));
    const agora = new Date().toISOString();
    banco.responder = (c) => {
      if (c.tabela === "reaper_alert_settings")
        return { data: { enabled: true, consecutive: 2, min_dead_per_run: 1, no_run_hours: 2, cooldown_hours: 6 } };
      if (c.tabela === "qa_reaper_runs")
        return { data: [
          { ran_at: agora, instagram_dead: 2, scrape_dead: 0, web_dead: 0, webhook_failed: 0 },
          { ran_at: agora, instagram_dead: 1, scrape_dead: 0, web_dead: 0, webhook_failed: 0 },
        ] };
      if (c.tabela === "reaper_alert_history" && c.acao === "select") return { data: null };
      if (c.tabela === "user_roles") return { data: [{ user_id: "admin-1" }, { user_id: "admin-2" }] };
      if (c.rpc === "organizacao_para_aviso")
        return { data: c.dados && (c.dados as { _user_id: string })._user_id === "admin-1" ? ORG : null };
      return undefined;
    };
    const res = await handler(pedidoDoCron());
    const corpo = (await res.json()) as { triggered: number };
    expect(corpo.triggered).toBe(1);
    const avisos = banco.consultas.filter((c) => c.tabela === "notifications" && c.acao === "insert");
    expect(avisos).toHaveLength(1);
    expect(avisos[0].dados).toMatchObject({ user_id: "admin-1", organization_id: ORG, type: "system" });
  });
});

describe("sla-alerts: aviso do sino com a organizacao do admin (E111)", () => {
  it("grava o aviso com a organizacao resolvida e pula admin sem organizacao", async () => {
    const { handler, banco } = await carregarEdge(() => import("../../sla-alerts/index.ts"));
    banco.responder = (c) => {
      if (c.tabela === "sla_alert_settings")
        return { data: { enabled: true, window_hours: 24, breach_pct: 20, min_sample: 10, cooldown_hours: 6 } };
      if (c.rpc === "sla_compliance_stats")
        return { data: [{ queue_kind: "scrape", breach_rate: 0.5, sample_size: 50, breaches: 25, with_sla: 50, p95_seconds: 300, sla_p95: 120 }, { queue_kind: "web", breach_rate: 0.05, sample_size: 50, breaches: 1, with_sla: 20, p95_seconds: 90, sla_p95: 120 }] };
      if (c.tabela === "sla_alert_history" && c.acao === "select") return { data: null };
      if (c.tabela === "user_roles") return { data: [{ user_id: "admin-1" }, { user_id: "admin-2" }] };
      if (c.rpc === "organizacao_para_aviso")
        return { data: c.dados && (c.dados as { _user_id: string })._user_id === "admin-1" ? ORG : null };
      return undefined;
    };
    const res = await handler(pedidoDoCron());
    const corpo = (await res.json()) as { triggered: number };
    expect(corpo.triggered).toBe(1);
    const avisos = banco.consultas.filter((c) => c.tabela === "notifications" && c.acao === "insert");
    expect(avisos).toHaveLength(1);
    expect(avisos[0].dados).toMatchObject({ user_id: "admin-1", organization_id: ORG, type: "system" });
  });
});

describe("pg-net-watchdog: aviso do sino com a organizacao do admin (E111)", () => {
  it("grava o aviso com a organizacao resolvida e pula admin sem organizacao", async () => {
    const { handler, banco } = await carregarEdge(() => import("../../pg-net-watchdog/index.ts"));
    banco.responder = (c) => {
      if (c.rpc === "pg_net_watchdog_try_lock") return { data: true };
      if (c.rpc === "pg_net_health")
        return { data: [{ total_requests: 100, error_count: 20, error_rate_pct: 20, p95_latency_ms: 50, backlog_pending: 0 }] };
      if (c.tabela === "user_roles") return { data: [{ user_id: "admin-1" }, { user_id: "admin-2" }] };
      if (c.rpc === "pg_net_watchdog_should_notify") return { data: true };
      if (c.rpc === "organizacao_para_aviso")
        return { data: c.dados && (c.dados as { _user_id: string })._user_id === "admin-1" ? ORG : null };
      return undefined;
    };
    const res = await handler(pedidoDoCron());
    const corpo = (await res.json()) as { notified: number };
    expect(corpo.notified).toBe(1);
    const avisos = banco.consultas.filter((c) => c.tabela === "notifications" && c.acao === "insert");
    expect(avisos).toHaveLength(1);
    expect(avisos[0].dados).toMatchObject({ user_id: "admin-1", organization_id: ORG, type: "system" });
  });
});

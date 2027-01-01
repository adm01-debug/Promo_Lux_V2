// E162 (A-127): quando o alerta da fila de erros dispara. Executa o handler de
// verdade: limite crítico, leituras consecutivas, pausa (cooldown) e Instagram.
import { describe, expect, it } from "vitest";
import {
  carregarEdge,
  filtroEq,
  pedido,
  pedidoDoCron,
} from "../../_shared/__tests__/_shims/edge";

const ORG = "11111111-1111-4111-8111-111111111111";
const HORA = 3_600_000;

interface Cenario {
  fila?: string;
  /** Pendentes das últimas leituras, da mais nova para a mais antiga. */
  leituras: number[];
  /** Há quantas horas saiu o último alerta. */
  ultimoAlertaHa?: number;
}

async function rodar({ fila = "scrape", leituras, ultimoAlertaHa }: Cenario) {
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  const config = {
    organization_id: ORG,
    queue_kind: fila,
    pending_critical: 100,
    consecutive: 3,
    cooldown_hours: 6,
    enabled: true,
  };
  banco.responder = (c) => {
    if (c.tabela === "dlq_alert_settings") return { data: [config] };
    if (c.tabela === "dlq_health_snapshots")
      return { data: leituras.map((n) => ({ pending_items: n })) };
    if (
      c.tabela === "dlq_alert_history" &&
      c.acao === "select" &&
      ultimoAlertaHa !== undefined
    ) {
      return {
        data: {
          triggered_at: new Date(
            Date.now() - ultimoAlertaHa * HORA,
          ).toISOString(),
        },
      };
    }
    if (c.tabela === "organization_members")
      return { data: [{ user_id: "admin-1" }] };
    return undefined;
  };
  const res = await handler(pedidoDoCron());
  const corpo = (await res.json()) as { triggered: number };
  const gravados = (tabela: string) =>
    banco.consultas.filter((c) => c.tabela === tabela && c.acao === "insert");
  return {
    corpo,
    banco,
    historico: gravados("dlq_alert_history"),
    avisos: gravados("notifications"),
  };
}

describe("dlq-alerts: decisão de alerta", () => {
  it("dispara quando todas as leituras chegam ao limite (igual já conta)", async () => {
    const { corpo, historico, avisos, banco } = await rodar({
      leituras: [100, 150, 100],
    });
    expect(corpo.triggered).toBe(1);
    expect(historico[0].dados).toMatchObject({
      organization_id: ORG,
      pending_items: 100,
      pending_critical: 100,
    });
    expect(avisos[0].dados).toMatchObject({
      user_id: "admin-1",
      organization_id: ORG,
      title: "DLQ crítica",
    });
    const admins = banco.consultas.find(
      (c) => c.tabela === "organization_members",
    )!;
    expect(filtroEq(admins, "organization_id")).toBe(ORG);
    expect(filtroEq(admins, "role")).toBe("admin");
  });

  it("não dispara se uma das leituras ficou abaixo do limite", async () => {
    const { corpo, avisos } = await rodar({ leituras: [150, 99, 150] });
    expect(corpo.triggered).toBe(0);
    expect(avisos).toHaveLength(0);
  });

  it("não dispara com histórico menor que o número de leituras pedido", async () => {
    const { corpo, historico } = await rodar({ leituras: [500, 500] });
    expect(corpo.triggered).toBe(0);
    expect(historico).toHaveLength(0);
  });

  it("respeita a pausa entre alertas e volta a avisar depois dela", async () => {
    expect(
      (await rodar({ leituras: [200, 200, 200], ultimoAlertaHa: 5 })).corpo
        .triggered,
    ).toBe(0);
    expect(
      (await rodar({ leituras: [200, 200, 200], ultimoAlertaHa: 7 })).corpo
        .triggered,
    ).toBe(1);
  });

  it("a fila do Instagram captura a própria leitura e gera aviso", async () => {
    const { corpo, avisos, banco } = await rodar({
      fila: "instagram",
      leituras: [100, 100, 100],
    });
    expect(corpo.triggered).toBe(1);
    expect(banco.consultas.map((c) => c.rpc)).toContain(
      "capture_instagram_dlq_health_snapshots",
    );
    expect(avisos[0].dados).toMatchObject({ title: "DLQ Instagram crítica" });
  });

  it("sem a credencial do cron não avalia nada", async () => {
    const { handler, banco } = await carregarEdge(() => import("../index.ts"));
    expect((await handler(pedido())).status).toBe(401);
    expect(banco.consultas).toHaveLength(0);
  });
});

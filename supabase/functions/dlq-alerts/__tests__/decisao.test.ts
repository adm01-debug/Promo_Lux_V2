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

// helpers recuperados do commit original (E162)
import { describe, expect, it } from 'vitest';
const AGORA = Date.parse('2026-12-28T12:00:00Z');

const CONFIG = { pending_critical: 100, consecutive: 3, cooldown_hours: 6 };

function capturas(...pendentes: number[]): CapturaSaude[] {
  return pendentes.map((p, i) => ({
    pending_items: p,
    captured_at: new Date(AGORA - i * 15 * 60_000).toISOString(),
  }));
}

const HA_7H = new Date(AGORA - 7 * 3600_000).toISOString();

const HA_1H = new Date(AGORA - 1 * 3600_000).toISOString();


// ---- testes do plano de execucao (E162) ----
const AGORA = Date.parse('2026-12-28T12:00:00Z');
const CONFIG = { pending_critical: 100, consecutive: 3, cooldown_hours: 6 };

function capturas(...pendentes: number[]): CapturaSaude[] {
  return pendentes.map((p, i) => ({
    pending_items: p,
    captured_at: new Date(AGORA - i * 15 * 60_000).toISOString(),
  }));
}

const HA_7H = new Date(AGORA - 7 * 3600_000).toISOString();
const HA_1H = new Date(AGORA - 1 * 3600_000).toISOString();

describe('dlq-alerts: limite critico', () => {
  it('alerta quando todas as capturas estao em ou acima do limite', () => {
    const d = decidirAlerta(CONFIG, capturas(150, 120, 100), null, AGORA);
    expect(d.alertar).toBe(true);
    expect(d.motivo).toBeUndefined();
    expect(d.pendentes_no_topo).toBe(150);
    expect(d.limite_critico).toBe(100);
  });

  it('nao alerta quando a captura mais antiga da janela esta abaixo', () => {
    const d = decidirAlerta(CONFIG, capturas(150, 120, 99), null, AGORA);
    expect(d.alertar).toBe(false);
    expect(d.motivo).toBe('abaixo_do_limite');
  });

  it('nao alerta com pico isolado na ultima captura', () => {
    const d = decidirAlerta(CONFIG, capturas(900, 10, 10), null, AGORA);
    expect(d.alertar).toBe(false);
  });

  it('trata pending_items nulo como zero', () => {
    const d = decidirAlerta(
      CONFIG,
      [{ pending_items: null, captured_at: HA_1H }, ...capturas(200, 200)],
      null,
      AGORA,
    );
    expect(d.alertar).toBe(false);
  });

  it('usa 100 de limite quando a configuracao nao define', () => {
    const d = decidirAlerta(
      { pending_critical: undefined as unknown as number, consecutive: 1, cooldown_hours: 6 },
      capturas(100),
      null,
      AGORA,
    );
    expect(d.limite_critico).toBe(LIMITE_CRITICO_PADRAO);
    expect(d.alertar).toBe(true);
  });
});

describe('dlq-alerts: historico insuficiente', () => {
  it('nao alerta com menos capturas que o numero de consecutivas', () => {
    const d = decidirAlerta(CONFIG, capturas(500, 500), null, AGORA);
    expect(d.alertar).toBe(false);
    expect(d.motivo).toBe('historico_insuficiente');
    expect(CONSECUTIVAS_PADRAO).toBe(3);
  });

  it('nao alerta com historico vazio', () => {
    const d = decidirAlerta(CONFIG, [], null, AGORA);
    expect(d.motivo).toBe('historico_insuficiente');
  });

  it('basta uma consecutiva a menos para nao alertar', () => {
    const d = decidirAlerta({ ...CONFIG, consecutive: 4 }, capturas(500, 500, 500), null, AGORA);
    expect(d.motivo).toBe('historico_insuficiente');
  });
});

describe('dlq-alerts: cooldown', () => {
  it('nao repete o alerta dentro do cooldown', () => {
    const d = decidirAlerta(CONFIG, capturas(500, 500, 500), HA_1H, AGORA);
    expect(d.alertar).toBe(false);
    expect(d.motivo).toBe('em_cooldown');
    expect(d.cooldown_ms).toBe(6 * 3600_000);
  });

  it('volta a alertar depois do cooldown', () => {
    const d = decidirAlerta(CONFIG, capturas(500, 500, 500), HA_7H, AGORA);
    expect(d.alertar).toBe(true);
  });

  it('respeita cooldown configurado pela organizacao', () => {
    const dentro = decidirAlerta({ ...CONFIG, cooldown_hours: 12 }, capturas(500, 500, 500), HA_7H, AGORA);
    const fora = decidirAlerta({ ...CONFIG, cooldown_hours: 2 }, capturas(500, 500, 500), HA_7H, AGORA);
    expect(dentro.motivo).toBe('em_cooldown');
    expect(fora.alertar).toBe(true);
  });

  it('usa 6 horas de cooldown quando a configuracao nao define', () => {
    const d = decidirAlerta(
      { ...CONFIG, cooldown_hours: undefined as unknown as number },
      capturas(500, 500, 500),
      HA_1H,
      AGORA,
    );
    expect(d.cooldown_ms).toBe(COOLDOWN_HORAS_PADRAO * 3600_000);
    expect(d.motivo).toBe('em_cooldown');
  });
});
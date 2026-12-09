/**
 * Item 22 da reverificacao de 05/12: workflows `active` com `last_run_at` de
 * julho/agosto. O cron rodava, mas a query aplicava `limit` ANTES de filtrar a
 * janela em memoria -- os mais antigos vencidos ocupavam as vagas e os demais
 * nunca eram olhados. Estes testes travam a regra: janela e paginacao.
 */
import { describe, expect, it } from "vitest";
import {
  deveRodarAgora,
  janelaDoWorkflow,
  workflowsProntosParaAgenda,
  TAMANHO_DA_PAGINA,
  JANELA_PADRAO_MINUTOS,
} from "../agenda.ts";

const agora = Date.parse("2026-12-09T12:00:00Z");

function fakeClient(linhas: unknown[]) {
  const leituras: Array<{ inicio: number; fim: number }> = [];
  const builder: Record<string, unknown> = {};
  for (const metodo of ["select", "eq", "is", "order"]) builder[metodo] = () => builder;
  builder.range = (inicio: number, fim: number) => {
    leituras.push({ inicio, fim });
    return Promise.resolve({ data: linhas.slice(inicio, fim + 1), error: null });
  };
  return { client: { from: () => builder }, leituras };
}

const wf = (id: string, config: unknown = {}, lastRun: string | null = null) => ({
  id,
  name: id,
  organization_id: "org",
  user_id: "user",
  config,
  last_run_at: lastRun,
});

describe("janela do workflow", () => {
  it("sem schedule_minutes no config usa 6 horas", () => {
    expect(janelaDoWorkflow({})).toBe(JANELA_PADRAO_MINUTOS * 60_000);
    expect(janelaDoWorkflow(null)).toBe(JANELA_PADRAO_MINUTOS * 60_000);
  });

  it("schedule_minutes 0 e manual", () => {
    expect(janelaDoWorkflow({ schedule_minutes: 0 })).toBeNull();
  });

  it("respeita o valor configurado e descarta valores invalidos", () => {
    expect(janelaDoWorkflow({ schedule_minutes: 15 })).toBe(15 * 60_000);
    expect(janelaDoWorkflow({ schedule_minutes: 720 })).toBe(720 * 60_000);
    expect(janelaDoWorkflow({ schedule_minutes: 5 })).toBe(JANELA_PADRAO_MINUTOS * 60_000);
    expect(janelaDoWorkflow({ schedule_minutes: "abc" })).toBe(JANELA_PADRAO_MINUTOS * 60_000);
  });
});

describe("deveRodarAgora", () => {
  it("workflow manual nunca entra na agenda, nem sem execucao anterior", () => {
    expect(deveRodarAgora({ config: { schedule_minutes: 0 }, last_run_at: null }, agora)).toBe(false);
    expect(deveRodarAgora({ config: { schedule_minutes: 0 }, last_run_at: "2026-12-01T00:00:00Z" }, agora)).toBe(false);
  });

  it("workflow nunca executado entra na agenda", () => {
    expect(deveRodarAgora({ config: {}, last_run_at: null }, agora)).toBe(true);
  });

  it("respeita a janela configurada", () => {
    const duasHorasAtras = new Date(agora - 2 * 60 * 60_000).toISOString();
    expect(deveRodarAgora({ config: { schedule_minutes: 360 }, last_run_at: duasHorasAtras }, agora)).toBe(false);
    expect(deveRodarAgora({ config: { schedule_minutes: 60 }, last_run_at: duasHorasAtras }, agora)).toBe(true);
  });
});

describe("workflowsProntosParaAgenda", () => {
  it("para de ler quando encontrou o limite de prontos", async () => {
    const { client, leituras } = fakeClient(Array.from({ length: 210 }, (_, i) => wf(`w${i}`)));
    const prontos = await workflowsProntosParaAgenda(client as never, 5, agora);
    expect(prontos).toHaveLength(5);
    expect(leituras).toEqual([{ inicio: 0, fim: TAMANHO_DA_PAGINA - 1 }]);
  });

  it("nao para na primeira pagina: workflow vencido atras de manuais ainda roda", async () => {
    const manuais = Array.from({ length: TAMANHO_DA_PAGINA }, (_, i) => wf(`manual${i}`, { schedule_minutes: 0 }));
    const vencido = wf("atrasado", {}, "2026-08-01T00:00:00Z");
    const { client, leituras } = fakeClient([...manuais, vencido]);

    const prontos = await workflowsProntosParaAgenda(client as never, 2, agora);

    expect(prontos.map((w) => w.id)).toEqual(["atrasado"]);
    expect(leituras).toEqual([
      { inicio: 0, fim: TAMANHO_DA_PAGINA - 1 },
      { inicio: TAMANHO_DA_PAGINA, fim: TAMANHO_DA_PAGINA * 2 - 1 },
    ]);
  });

  it("ultima pagina parcial encerra a leitura", async () => {
    const { client, leituras } = fakeClient([wf("vencido", {}, "2026-08-01T00:00:00Z")]);
    const prontos = await workflowsProntosParaAgenda(client as never, 5, agora);
    expect(prontos.map((w) => w.id)).toEqual(["vencido"]);
    expect(leituras).toHaveLength(1);
  });
});
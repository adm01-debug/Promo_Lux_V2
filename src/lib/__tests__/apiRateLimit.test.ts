import { describe, it, expect } from "vitest";
import {
  LIMITE_REQUISICOES_POR_HORA,
  PERCENTUAL_DE_ATENCAO,
  calcularConsumoDaChave,
  consumoEmAtencao,
  type JanelaDeRateLimit,
} from "@/lib/apiRateLimit";

const CHAVE = "11111111-1111-1111-1111-111111111111";

function janela(windowStart: string, count: number): JanelaDeRateLimit {
  return { api_key_id: CHAVE, window_start: windowStart, count };
}

describe("calcularConsumoDaChave", () => {
  it("soma apenas as linhas da hora corrente", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T13:00:00.000Z", 40), janela("2026-12-12T12:00:00.000Z", 500)],
      new Date("2026-12-12T13:42:10.000Z"),
    );

    expect(consumo.requisicoesNaHora).toBe(40);
    expect(consumo.picoAnterior).toBe(500);
  });

  it("converte a contagem em percentual do limite, arredondado", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T13:00:00.000Z", LIMITE_REQUISICOES_POR_HORA / 3)],
      new Date("2026-12-12T13:05:00.000Z"),
    );

    expect(consumo.percentualDoLimite).toBe(33);
    expect(consumoEmAtencao(consumo)).toBe(false);
  });

  it("limita o percentual a 100 quando a cota estoura", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T13:00:00.000Z", LIMITE_REQUISICOES_POR_HORA * 2)],
      new Date("2026-12-12T13:59:59.000Z"),
    );

    expect(consumo.percentualDoLimite).toBe(100);
    expect(consumoEmAtencao(consumo)).toBe(true);
  });

  it("avisa no ponto de atenção", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T13:00:00.000Z", (LIMITE_REQUISICOES_POR_HORA * PERCENTUAL_DE_ATENCAO) / 100)],
      new Date("2026-12-12T13:10:00.000Z"),
    );

    expect(consumo.percentualDoLimite).toBe(PERCENTUAL_DE_ATENCAO);
    expect(consumoEmAtencao(consumo)).toBe(true);
  });

  it("zera sempre na hora cheia seguinte", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T23:00:00.000Z", 7)],
      new Date("2026-12-12T23:31:00.000Z"),
    );

    expect(consumo.reiniciaEm.getUTCMinutes()).toBe(0);
    expect(consumo.reiniciaEm.getUTCSeconds()).toBe(0);
    expect(consumo.reiniciaEm.getTime()).toBe(new Date("2026-12-13T00:00:00.000Z").getTime());
  });

  it("trata chave sem uso registrado como consumo zero", () => {
    const consumo = calcularConsumoDaChave([], new Date("2026-12-12T13:00:00.000Z"));

    expect(consumo.requisicoesNaHora).toBe(0);
    expect(consumo.picoAnterior).toBe(0);
    expect(consumo.percentualDoLimite).toBe(0);
    expect(consumoEmAtencao(consumo)).toBe(false);
  });

  it("ignora janelas com data inválida e horas futuras", () => {
    const consumo = calcularConsumoDaChave(
      [janela("nao-e-data", 99), janela("2026-12-12T14:00:00.000Z", 88), janela("2026-12-12T13:00:00.000Z", 3)],
      new Date("2026-12-12T13:30:00.000Z"),
    );

    expect(consumo.requisicoesNaHora).toBe(3);
    expect(consumo.picoAnterior).toBe(0);
  });


  // Gap G4: o teto deixou de ser fixo em 600/h e virou o plano da organizacao.
  it("usa o teto do plano no percentual consumido", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T13:00:00.000Z", 3000)],
      new Date("2026-12-12T13:30:00.000Z"),
      12000,
    );

    expect(consumo.percentualDoLimite).toBe(25);
    expect(consumoEmAtencao(consumo)).toBe(false);
  });

  it("acusa atencao quando o plano menor e quase esgotado", () => {
    const consumo = calcularConsumoDaChave(
      [janela("2026-12-12T13:00:00.000Z", 600)],
      new Date("2026-12-12T13:30:00.000Z"),
      LIMITE_REQUISICOES_POR_HORA,
    );

    expect(consumo.percentualDoLimite).toBe(100);
    expect(consumoEmAtencao(consumo)).toBe(true);
  });
});

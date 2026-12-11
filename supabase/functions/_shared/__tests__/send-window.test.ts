import { describe, it, expect } from "vitest";
import {
  dentroDaJanela, proximaJanela, horaLocal, fusoValido, janelaDaCampanha, JANELA_PADRAO,
} from "../send-window";

const SP = "America/Sao_Paulo";
const comercial = { ...JANELA_PADRAO, enabled: true };

describe("janela de envio (C6)", () => {
  it("libera sempre quando a campanha nao tem janela configurada", () => {
    const madrugada = new Date("2026-12-13T06:00:00Z"); // domingo 03:00 em SP
    expect(dentroDaJanela(madrugada, SP, JANELA_PADRAO)).toBe(true);
    expect(proximaJanela(madrugada, SP, JANELA_PADRAO)).toEqual(madrugada);
  });

  it("bloqueia fora do horario comercial e reagenda para a abertura do proximo dia util", () => {
    const madrugada = new Date("2026-12-13T06:00:00Z"); // domingo 03:00 em SP
    expect(dentroDaJanela(madrugada, SP, comercial)).toBe(false);
    // Segunda 14/12 as 08:00 em SP = 11:00Z
    expect(proximaJanela(madrugada, SP, comercial).toISOString()).toBe("2026-12-14T11:00:00.000Z");
  });

  it("reagenda para a manha seguinte quando o expediente do dia ja fechou", () => {
    const fimDoDia = new Date("2026-12-14T22:30:00Z"); // segunda 19:30 em SP
    expect(dentroDaJanela(fimDoDia, SP, comercial)).toBe(false);
    expect(proximaJanela(fimDoDia, SP, comercial).toISOString()).toBe("2026-12-15T11:00:00.000Z");
  });

  it("nao reagenda quem ja esta dentro da janela", () => {
    const dentro = new Date("2026-12-14T14:00:00Z"); // segunda 11:00 em SP
    expect(dentroDaJanela(dentro, SP, comercial)).toBe(true);
    expect(proximaJanela(dentro, SP, comercial)).toEqual(dentro);
  });

  it("respeita o fuso do destinatario, nao o do servidor", () => {
    // 12:00Z = 09:00 em Sao Paulo (dentro) e 13:00 em Lisboa (dentro)
    const instante = new Date("2026-12-14T12:00:00Z");
    expect(dentroDaJanela(instante, SP, comercial)).toBe(true);
    // 03:00Z = meia-noite em Sao Paulo (fora) e 04:00 em Lisboa (fora)
    const madrugada = new Date("2026-12-14T03:00:00Z");
    expect(dentroDaJanela(madrugada, "Europe/Lisbon", comercial)).toBe(false);
  });

  it("cai no fuso padrao quando o fuso da empresa e invalido", () => {
    expect(fusoValido("Marte/Olympus")).toBe(SP);
    expect(fusoValido(null)).toBe(SP);
    expect(fusoValido(SP)).toBe(SP);
  });

  it("calcula dia da semana ISO da hora local", () => {
    // sabado 12/12 as 03:00 em SP
    expect(horaLocal(new Date("2026-12-12T06:00:00Z"), SP)).toMatchObject({ hora: 3, diaSemana: 6 });
    // domingo 23:00 em SP = segunda 02:00Z
    expect(horaLocal(new Date("2026-12-14T02:00:00Z"), SP)).toMatchObject({ hora: 23, diaSemana: 7 });
  });

  it("saneia config invalida vinda do banco", () => {
    expect(janelaDaCampanha({ send_window_enabled: true, send_window_start: 20, send_window_end: 6 }))
      .toMatchObject({ startHour: 8, endHour: 18 });
    expect(janelaDaCampanha(null)).toEqual(JANELA_PADRAO);
    expect(janelaDaCampanha({ send_window_enabled: true, send_window_start: 9, send_window_end: 17, send_window_days: [1, 3, 5] }))
      .toEqual({ enabled: true, startHour: 9, endHour: 17, days: [1, 3, 5] });
  });
});

import { describe, expect, it } from "vitest";
import { dataDeInicioParaIso, dataDeInicioParaCampo, situacaoDeInicio } from "../campaign-start";

describe("data de inicio da campanha", () => {
  it("converte AAAA-MM-DD para meio-dia UTC, sem escorregar de dia em fuso negativo", () => {
    expect(dataDeInicioParaIso("2026-03-10")).toBe("2026-03-10T12:00:00.000Z");
  });

  it("devolve null para campo vazio ou incompleto, para o banco receber null", () => {
    expect(dataDeInicioParaIso("")).toBeNull();
    expect(dataDeInicioParaIso("2026-03")).toBeNull();
  });

  it("recusa data impossivel em vez de deixar o Date normalizar", () => {
    expect(dataDeInicioParaIso("2026-02-31")).toBeNull();
  });

  it("preenche o campo de edicao com o dia gravado", () => {
    expect(dataDeInicioParaCampo("2026-03-10T12:00:00.000Z")).toBe("2026-03-10");
    expect(dataDeInicioParaCampo(null)).toBe("");
  });

  it("distingue agendada de iniciada pela hora atual", () => {
    const agora = new Date("2026-03-10T18:00:00.000Z");
    expect(situacaoDeInicio("2026-03-10T12:00:00.000Z", agora)).toBe("iniciada");
    expect(situacaoDeInicio("2026-03-20T12:00:00.000Z", agora)).toBe("agendada");
    expect(situacaoDeInicio(null, agora)).toBe("sem-data");
  });
});

import { describe, expect, it } from "vitest";
import {
  mesDaCoorte, mesesDeDiferenca, montarCoortes, percentualDaCelula, rotuloDoEvento, rotuloDoMes,
} from "../cohort";

describe("cohort", () => {
  it("extrai o mes em UTC", () => {
    expect(mesDaCoorte("2026-03-31T23:30:00Z")).toBe("2026-03");
    expect(mesDaCoorte("2026-01-01T00:00:00Z")).toBe("2026-01");
    expect(mesDaCoorte("nao-e-data")).toBeNull();
  });

  it("conta diferenca em meses atravessando o ano", () => {
    expect(mesesDeDiferenca("2026-11-20T00:00:00Z", "2027-02-02T00:00:00Z")).toBe(3);
    expect(mesesDeDiferenca("2026-03-01T00:00:00Z", "2026-03-31T00:00:00Z")).toBe(0);
    expect(mesesDeDiferenca("2026-03-31T00:00:00Z", "2026-02-01T00:00:00Z")).toBe(-1);
  });

  it("monta coortes contando empresas distintas e ignorando eventos fora da janela", () => {
    const empresas = [
      { id: "a", created_at: "2026-01-10T00:00:00Z" },
      { id: "b", created_at: "2026-01-20T00:00:00Z" },
      { id: "c", created_at: "2026-02-05T00:00:00Z" },
    ];
    const eventos = [
      { company_id: "a", created_at: "2026-01-15T00:00:00Z" },  // M0
      { company_id: "a", created_at: "2026-02-15T00:00:00Z" },  // M1 (mesma empresa)
      { company_id: "b", created_at: "2026-02-20T00:00:00Z" },  // M1
      { company_id: "c", created_at: "2026-02-06T00:00:00Z" },  // M0 da coorte de fev
      { company_id: "a", created_at: "2025-12-01T00:00:00Z" },  // antes da criacao -> ignora
      { company_id: "z", created_at: "2026-01-15T00:00:00Z" },  // empresa desconhecida -> ignora
      { company_id: null, created_at: "2026-01-15T00:00:00Z" },  // sem empresa -> ignora
    ];

    const linhas = montarCoortes(empresas, eventos, 3);
    expect(linhas.map((l) => l.mes)).toEqual(["2026-02", "2026-01"]);

    const fev = linhas[0];
    expect(fev.tamanho).toBe(1);
    expect(fev.conversoes).toEqual([1, 0, 0]);

    const jan = linhas[1];
    expect(jan.tamanho).toBe(2);
    // "a" aparece em M0 e M1, mas cada coluna conta empresa distinta.
    expect(jan.conversoes).toEqual([1, 2, 0]);
  });

  it("respeita o limite de meses e nao inventa coluna", () => {
    const empresas = [{ id: "a", created_at: "2026-01-01T00:00:00Z" }];
    const eventos = [{ company_id: "a", created_at: "2026-05-01T00:00:00Z" }]; // M4
    const linhas = montarCoortes(empresas, eventos, 3);
    expect(linhas[0].conversoes).toEqual([0, 0, 0]);
    expect(montarCoortes(empresas, eventos, 6)[0].conversoes).toEqual([0, 0, 0, 0, 1, 0]);
  });

  it("calcula percentual e rotulo sem quebrar em coorte vazia", () => {
    const linha = { mes: "2026-01", tamanho: 0, conversoes: [0, 0] };
    expect(percentualDaCelula(linha, 0)).toBeNull();
    expect(percentualDaCelula({ mes: "2026-01", tamanho: 4, conversoes: [1, 3] }, 1)).toBe(75);
    expect(percentualDaCelula({ mes: "2026-01", tamanho: 4, conversoes: [1] }, 5)).toBeNull();
    expect(rotuloDoMes("2026-03")).toBe("mar/26");
  });
});

describe("E104 — evento ganho e filtro por origem", () => {
  it("filtra as empresas pela origem antes de montar a coorte", () => {
    const empresas = [
      { id: "a", created_at: "2026-01-05T00:00:00Z", source: "Google Maps" },
      { id: "b", created_at: "2026-01-06T00:00:00Z", source: "LinkedIn" },
    ];
    const eventos = [
      { company_id: "a", created_at: "2026-02-01T00:00:00Z" },
      { company_id: "b", created_at: "2026-02-02T00:00:00Z" },
    ];
    const linhas = montarCoortes(empresas, eventos, 3, "LinkedIn");
    expect(linhas).toHaveLength(1);
    expect(linhas[0].tamanho).toBe(1);
    expect(linhas[0].conversoes[1]).toBe(1);
  });

  it("sem origem informada, conta todas as empresas", () => {
    const empresas = [
      { id: "a", created_at: "2026-01-05T00:00:00Z", source: "Google Maps" },
      { id: "b", created_at: "2026-01-06T00:00:00Z", source: "LinkedIn" },
    ];
    const linhas = montarCoortes(empresas, [], 3);
    expect(linhas[0].tamanho).toBe(2);
  });

  it("rotulo do evento", () => {
    expect(rotuloDoEvento("ganho")).toBe("negócio ganho");
    expect(rotuloDoEvento("aberto")).toBe("negócio aberto");
  });
});

import { describe, it, expect } from "vitest";
import { calculateIPCScore } from "../scoring.ts";
import { normalizarCriterios } from "../normalizarCriterios.ts";

/**
 * Copia exata de `DEFAULT_CRITERIA` em `src/hooks/useICPConfig.ts` — o formato
 * que a tela de perfil ideal realmente grava em `ipc_config.criteria`. Os
 * testes antigos so exercitavam o objeto `{ sectors, locations }`, que a tela
 * nunca produziu; por isso o defeito da etapa 093 sobreviveu.
 */
const FORMATO_DA_TELA = [
  { id: "sector", label: "Setor / Indústria", type: "tags", value: ["SaaS B2B", "Fintech", "E-commerce"], weight: 90 },
  { id: "location", label: "Localização", type: "tags", value: ["São Paulo", "Rio de Janeiro", "Belo Horizonte"], weight: 70 },
  { id: "employees", label: "Nº de Funcionários", type: "range", value: [10, 500], weight: 60 },
  { id: "revenue", label: "Faturamento Anual (R$)", type: "range", value: [500000, 50000000], weight: 85 },
  { id: "online_presence", label: "Presença Online", type: "select", value: "strong", weight: 40 },
];

describe("normalizarCriterios", () => {
  it("traduz a lista da tela para sectors/locations", () => {
    expect(normalizarCriterios(FORMATO_DA_TELA)).toEqual({
      sectors: ["SaaS B2B", "Fintech", "E-commerce"],
      locations: ["São Paulo", "Rio de Janeiro", "Belo Horizonte"],
    });
  });

  it("mantem o objeto legado como veio", () => {
    const legado = { sectors: ["tecnologia"], locations: ["campinas"] };
    expect(normalizarCriterios(legado)).toEqual(legado);
  });

  it("devolve undefined quando nao ha configuracao", () => {
    expect(normalizarCriterios(undefined)).toBeUndefined();
    expect(normalizarCriterios(null)).toBeUndefined();
    expect(normalizarCriterios([])).toBeUndefined();
  });

  it("aceita a lista embrulhada em { criteria }", () => {
    expect(normalizarCriterios({ criteria: FORMATO_DA_TELA })?.sectors)
      .toEqual(["SaaS B2B", "Fintech", "E-commerce"]);
  });

  it("aceita JSON em texto", () => {
    expect(normalizarCriterios(JSON.stringify(FORMATO_DA_TELA))?.locations).toContain("São Paulo");
  });

  it("tolera criterio de tags com valor unico em texto", () => {
    expect(normalizarCriterios([{ id: "sector", value: "Fintech", weight: 90 }]))
      .toEqual({ sectors: ["Fintech"], locations: [] });
  });
});

describe("calculateIPCScore no formato real da tela (etapa 094)", () => {
  it("da os 30 pontos de setor para empresa do segmento configurado", () => {
    expect(calculateIPCScore({ category: "Fintech" }, FORMATO_DA_TELA)).toBe(30);
  });

  it("soma setor (30) e local (20) quando os dois batem", () => {
    const empresa = { category: "Desenvolvimento de SaaS B2B", address: "Av. Paulista, São Paulo - SP" };
    expect(calculateIPCScore(empresa, FORMATO_DA_TELA)).toBe(50);
  });

  it("passa de 50 com sinais de enriquecimento — o teto antigo deixava de existir", () => {
    const empresa = {
      category: "Fintech",
      address: "São Paulo",
      email: "contato@x.com",
      phone: "11999999999",
      website: "https://x.com",
      rating: "4.8",
    };
    // 30 setor + 20 local + 15 email + 10 telefone + 10 site + 15 avaliacao
    expect(calculateIPCScore(empresa, FORMATO_DA_TELA)).toBe(100);
  });

  it("setor sozinho ja vale mais que qualquer empresa conseguia antes (teto era 50)", () => {
    // 30 setor + 15 e-mail + 10 avaliacao 4.0 = 55, acima do teto antigo de 50.
    const empresa = { category: "E-commerce", email: "a@b.com", rating: 4.0 };
    const score = calculateIPCScore(empresa, FORMATO_DA_TELA);
    expect(score).toBe(55);
    expect(score).toBeGreaterThan(50);
  });

  it("empresa completa cruza o limite de qualificacao de 60", () => {
    const empresa = { category: "E-commerce", address: "São Paulo", email: "a@b.com", rating: 4.0 };
    // 30 setor + 20 local + 15 e-mail + 10 avaliacao = 75
    expect(calculateIPCScore(empresa, FORMATO_DA_TELA)).toBe(75);
  });

  it("nao pontua setor fora da lista", () => {
    expect(calculateIPCScore({ category: "Padaria" }, FORMATO_DA_TELA)).toBe(0);
  });
});
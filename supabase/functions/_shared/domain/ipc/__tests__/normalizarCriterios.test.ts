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
    expect(normalizarCriterios(FORMATO_DA_TELA)).toMatchObject({
      sectors: ["SaaS B2B", "Fintech", "E-commerce"],
      locations: ["São Paulo", "Rio de Janeiro", "Belo Horizonte"],
    });
  });

  it("mantem o objeto legado como veio", () => {
    const legado = { sectors: ["tecnologia"], locations: ["campinas"] };
    expect(normalizarCriterios(legado)).toMatchObject(legado);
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
      .toMatchObject({ sectors: ["Fintech"], locations: [] });
  });

  // Etapa 096: o peso de cada criterio sai da traducao junto com o valor.
  it("devolve o peso de cada criterio da lista (etapa 096)", () => {
    expect(normalizarCriterios(FORMATO_DA_TELA)?.pesos).toEqual({
      sector: 90,
      location: 70,
      employees: 60,
      revenue: 85,
      online_presence: 40,
    });
  });

  it("usa o peso da formula antiga no objeto legado, que nao guarda peso", () => {
    expect(normalizarCriterios({ sectors: ["x"], locations: ["y"] })?.pesos)
      .toEqual({ sector: 30, location: 20 });
  });

  it("cai no peso padrao da tela quando o registro nao traz weight", () => {
    expect(normalizarCriterios([{ id: "sector", value: ["Fintech"] }])?.pesos)
      .toEqual({ sector: 90 });
  });

  // Etapa 097: os tres criterios que a tela oferecia e ninguem lia.
  it("traduz funcionarios, faturamento e presenca online (etapa 097)", () => {
    expect(normalizarCriterios(FORMATO_DA_TELA)).toMatchObject({
      employees: [10, 500],
      revenue: [500000, 50000000],
      onlinePresence: "strong",
    });
  });

  it("ignora criterio de id desconhecido em vez de consumir peso", () => {
    expect(normalizarCriterios([{ id: "chute", value: ["x"], weight: 100 }])).toBeUndefined();
  });
});

describe("calculateIPCScore no formato real da tela (etapa 094)", () => {
  // Etapa 096: no formato da tela os pontos de perfil sao repartidos pelos
  // pesos (soma 345), e nao mais 30 fixos para setor e 20 para local:
  //   setor 50*90/345 = 13,04 · local 50*70/345 = 10,14
  //   funcionarios 8,70 · faturamento 12,32 · presenca online 5,80
  it("da a fatia de setor (peso 90) para empresa do segmento configurado", () => {
    expect(calculateIPCScore({ category: "Fintech" }, FORMATO_DA_TELA)).toBe(13);
  });

  it("soma as fatias de setor e local quando os dois batem", () => {
    const empresa = { category: "Desenvolvimento de SaaS B2B", address: "Av. Paulista, São Paulo - SP" };
    // 13,04 + 10,14 = 23,19
    expect(calculateIPCScore(empresa, FORMATO_DA_TELA)).toBe(23);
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
    // 13,04 setor + 10,14 local + 15 email + 10 telefone + 10 site + 15 avaliacao.
    // Presenca online exigida e "strong" (site + rede social) e a empresa so tem
    // site, entao essa fatia nao entra.
    const score = calculateIPCScore(empresa, FORMATO_DA_TELA);
    expect(score).toBe(73);
    expect(score).toBeGreaterThan(50);
  });

  it("setor sozinho ja vale mais que qualquer empresa conseguia antes (teto era 50)", () => {
    // 13,04 setor + 15 e-mail + 10 avaliacao 4.0 = 38,04.
    const empresa = { category: "E-commerce", email: "a@b.com", rating: 4.0 };
    expect(calculateIPCScore(empresa, FORMATO_DA_TELA)).toBe(38);
  });

  it("empresa completa cruza o limite de qualificacao de 60", () => {
    const empresa = {
      category: "E-commerce",
      address: "São Paulo",
      email: "a@b.com",
      phone: "1130001000",
      website: "https://x.com",
      instagram_url: "https://instagram.com/x",
      rating: 4.6,
    };
    // 13,04 + 10,14 + 5,80 (site + rede social = presenca forte) + 15 + 10 + 10 + 15 = 79
    const score = calculateIPCScore(empresa, FORMATO_DA_TELA);
    expect(score).toBe(79);
    expect(score).toBeGreaterThanOrEqual(60);
  });

  it("empresa so com setor, local e e-mail fica abaixo do limite de 60", () => {
    const empresa = { category: "E-commerce", address: "São Paulo", email: "a@b.com", rating: 4.0 };
    // 13,04 + 10,14 + 15 + 10 = 48,19
    expect(calculateIPCScore(empresa, FORMATO_DA_TELA)).toBe(48);
  });

  it("nao pontua setor fora da lista", () => {
    expect(calculateIPCScore({ category: "Padaria" }, FORMATO_DA_TELA)).toBe(0);
  });
});

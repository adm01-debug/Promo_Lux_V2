import { describe, it, expect } from "vitest";
import { calculateIPCScore } from "../scoring.ts";

/**
 * Etapas 095, 096 e 097.
 *
 * 095 — havia duas formulas para a mesma nota: esta (usada pela raspagem, via
 *       `_shared/scrape-results-save.ts`) e uma copia dentro de
 *       `workflow-engine/index.ts`, que dava +5 por criterio nao atendido,
 *       +15/+10 quando nada estava configurado e +5 por volume de avaliacoes.
 *       A mesma empresa recebia duas notas. Agora so existe esta, e ela le os
 *       dois jeitos de nomear os campos (`sector`/`location`/`raw_data.rating`
 *       do motor de fluxos e `category`/`address`/`rating` da raspagem).
 * 096 — os pesos da tela repartem os 50 pontos de aderencia ao perfil.
 * 097 — `employees`, `revenue` e `online_presence` passam a ser avaliados.
 */

/** Pesos da tela (`DEFAULT_CRITERIA`): soma 345. */
const PERFIL = [
  { id: "sector", type: "tags", value: ["Fintech"], weight: 90 },
  { id: "location", type: "tags", value: ["São Paulo"], weight: 70 },
  { id: "employees", type: "range", value: [10, 500], weight: 60 },
  { id: "revenue", type: "range", value: [500000, 50000000], weight: 85 },
  { id: "online_presence", type: "select", value: "strong", weight: 40 },
];

function comPeso(id: string, peso: number) {
  return PERFIL.map((c) => (c.id === id ? { ...c, weight: peso } : c));
}

describe("etapa 095 — uma formula para os dois caminhos", () => {
  it("da a mesma nota para a empresa vinda do motor de fluxos e da raspagem", () => {
    const doMotorDeFluxos = {
      sector: "Fintech",
      location: "Av. Paulista, São Paulo - SP",
      email: "a@b.com",
      phone: "1130001000",
      website: "https://x.com",
      instagram_url: "https://instagram.com/x",
      raw_data: { rating: 4.6, reviews_count: 120 },
    };
    const daRaspagem = {
      category: "Fintech",
      address: "Av. Paulista, São Paulo - SP",
      email: "a@b.com",
      phone: "1130001000",
      website: "https://x.com",
      instagram_url: "https://instagram.com/x",
      rating: 4.6,
    };
    const notaMotor = calculateIPCScore(doMotorDeFluxos, PERFIL);
    expect(notaMotor).toBe(calculateIPCScore(daRaspagem, PERFIL));
    // 13,04 setor + 10,14 local + 5,80 presenca + 15 + 10 + 10 + 15
    expect(notaMotor).toBe(79);
  });

  it("organizacao sem perfil configurado mantem a linha de base de 50", () => {
    // A copia do motor de fluxos dava +15/+10 ("sem criterio") e chegava a 25.
    expect(calculateIPCScore({ sector: "Fintech" })).toBe(50);
    expect(calculateIPCScore({ sector: "Fintech" }, [])).toBe(50);
  });

  it("nao da ponto de consolacao para empresa fora do perfil", () => {
    // A copia do motor de fluxos somava +5 setor e +5 local nesse caso.
    expect(calculateIPCScore({ sector: "Padaria", location: "Manaus" }, PERFIL)).toBe(0);
  });
});

describe("etapa 096 — o peso configurado muda a nota", () => {
  it("o mesmo setor vale mais com peso 90 do que com peso 10", () => {
    const empresa = { category: "Fintech" };
    const comPesoAlto = calculateIPCScore(empresa, comPeso("sector", 90));
    const comPesoBaixo = calculateIPCScore(empresa, comPeso("sector", 10));
    expect(comPesoAlto).toBe(13); // 50 * 90/345
    expect(comPesoBaixo).toBe(2); // 50 * 10/265
    expect(comPesoAlto).toBeGreaterThan(comPesoBaixo);
  });

  it("subir o peso de um criterio baixa a fatia dos outros", () => {
    const empresa = { category: "Fintech", address: "São Paulo" };
    // Com setor em 90: 13,04 + 10,14 = 23,19. Com setor em 10, local sobe
    // para 50*70/265 = 13,21 e o total cai para 15,09.
    expect(calculateIPCScore(empresa, comPeso("sector", 90))).toBe(23);
    expect(calculateIPCScore(empresa, comPeso("sector", 10))).toBe(15);
  });

  it("todos os pesos em zero: o perfil nao soma e a nota fica nos sinais", () => {
    const perfil = PERFIL.map((c) => ({ ...c, weight: 0 }));
    const empresa = { category: "Fintech", address: "São Paulo", email: "a@b.com" };
    expect(calculateIPCScore(empresa, perfil)).toBe(15);
  });

  it("todos os pesos no maximo: fatia igual para os cinco criterios", () => {
    const perfil = PERFIL.map((c) => ({ ...c, weight: 100 }));
    expect(calculateIPCScore({ category: "Fintech" }, perfil)).toBe(10); // 50/5
  });

  it("nunca passa de 100 nem fica negativa", () => {
    const empresa = {
      category: "Fintech",
      address: "São Paulo",
      employees: "120",
      revenue: 1_000_000,
      website: "https://x.com",
      linkedin_url: "https://linkedin.com/company/x",
      email: "a@b.com",
      phone: "1130001000",
      rating: 5,
    };
    expect(calculateIPCScore(empresa, PERFIL)).toBe(100);
    expect(calculateIPCScore({}, PERFIL)).toBe(0);
    expect(calculateIPCScore({}, PERFIL)).toBeGreaterThanOrEqual(0);
  });
});

describe("etapa 097 — funcionarios, faturamento e presenca online", () => {
  it("funcionarios dentro da faixa valem a fatia do criterio", () => {
    expect(calculateIPCScore({ employees: "120" }, PERFIL)).toBe(9); // 50 * 60/345
  });

  it("le faixa escrita em texto na coluna (\"50-200\")", () => {
    expect(calculateIPCScore({ employees: "50-200" }, PERFIL)).toBe(9);
  });

  it("nao pontua funcionarios fora da faixa", () => {
    expect(calculateIPCScore({ employees: "800" }, PERFIL)).toBe(0);
  });

  it("texto sem numero (\"ME\", \"Media\") nao pontua nem quebra", () => {
    expect(calculateIPCScore({ employees: "ME" }, PERFIL)).toBe(0);
    expect(calculateIPCScore({ employees: null }, PERFIL)).toBe(0);
  });

  it("faturamento dentro da faixa vale a fatia do criterio", () => {
    expect(calculateIPCScore({ revenue: 1_000_000 }, PERFIL)).toBe(12); // 50 * 85/345
  });

  it("nao pontua faturamento fora da faixa nem ausente", () => {
    expect(calculateIPCScore({ revenue: 100 }, PERFIL)).toBe(0);
    expect(calculateIPCScore({ revenue: null }, PERFIL)).toBe(0);
  });

  it("presenca forte exige site e rede social", () => {
    const soSite = { website: "https://x.com" };
    const siteERede = { website: "https://x.com", instagram_url: "https://instagram.com/x" };
    // Os 10 pontos de site entram nos dois; a fatia de 5,80 do criterio so no segundo.
    expect(calculateIPCScore(soSite, PERFIL)).toBe(10);
    expect(calculateIPCScore(siteERede, PERFIL)).toBe(16);
  });

  it("presenca media exige so site", () => {
    const perfil = PERFIL.map((c) => (c.id === "online_presence" ? { ...c, value: "medium" } : c));
    expect(calculateIPCScore({ website: "https://x.com" }, perfil)).toBe(16);
  });

  it("presenca \"qualquer\" sempre atende", () => {
    const perfil = PERFIL.map((c) => (c.id === "online_presence" ? { ...c, value: "any" } : c));
    expect(calculateIPCScore({}, perfil)).toBe(6);
  });
});

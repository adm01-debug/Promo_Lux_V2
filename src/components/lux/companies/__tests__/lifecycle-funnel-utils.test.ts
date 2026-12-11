import { describe, expect, it } from "vitest";
import { contarPorEstagio } from "@/components/lux/companies/lifecycle-funnel-utils";

describe("contarPorEstagio", () => {
  it("conta estagio nulo como lead", () => {
    const r = contarPorEstagio([{ lifecycleStage: null }, { lifecycleStage: "lead" }, {}]);
    expect(r.find((e) => e.value === "lead")!.count).toBe(3);
  });

  it("devolve os seis estagios na ordem do funil, com zero quando vazio", () => {
    const r = contarPorEstagio([{ lifecycleStage: "cliente" }]);
    expect(r.map((e) => e.value)).toEqual(["lead", "mql", "sql", "oportunidade", "cliente", "churn"]);
    expect(r.reduce((a, e) => a + e.count, 0)).toBe(1);
    expect(r.find((e) => e.value === "sql")!.count).toBe(0);
  });

  it("soma o total de linhas recebidas", () => {
    const r = contarPorEstagio([
      { lifecycleStage: "mql" }, { lifecycleStage: "mql" }, { lifecycleStage: "churn" },
    ]);
    expect(r.reduce((a, e) => a + e.count, 0)).toBe(3);
  });

  it("ignora estagio desconhecido em vez de inventar categoria", () => {
    const r = contarPorEstagio([{ lifecycleStage: "qualquer_coisa" }]);
    expect(r.reduce((a, e) => a + e.count, 0)).toBe(0);
  });
});

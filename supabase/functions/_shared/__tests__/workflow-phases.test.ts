import { describe, expect, it } from "vitest";
import { declaredPhases, phaseEnabled } from "../workflow-phases.ts";

describe("declaredPhases", () => {
  it("devolve vazio para steps ausente, nulo ou nao-array", () => {
    expect(declaredPhases(undefined)).toEqual([]);
    expect(declaredPhases(null)).toEqual([]);
    expect(declaredPhases({})).toEqual([]);
    expect(declaredPhases("scrape")).toEqual([]);
  });

  it("ignora entradas sem phase ou com phase nao-string", () => {
    expect(declaredPhases([{ label: "x" }, { phase: 42 }, null, "y"])).toEqual([]);
  });

  it("coleta as fases declaradas", () => {
    expect(declaredPhases([{ phase: "scrape" }, { phase: "ipc_score" }])).toEqual([
      "scrape",
      "ipc_score",
    ]);
  });
});

describe("phaseEnabled", () => {
  it("workflow legado (steps vazio) roda todas as fases", () => {
    for (const phase of ["scrape", "enrich", "ipc_score"] as const) {
      expect(phaseEnabled([], phase)).toBe(true);
      expect(phaseEnabled(undefined, phase)).toBe(true);
      expect(phaseEnabled([{ label: "sem phase" }], phase)).toBe(true);
    }
  });

  it("steps declarados habilitam apenas as fases listadas", () => {
    const steps = [{ phase: "scrape" }, { phase: "ipc_score" }];
    expect(phaseEnabled(steps, "scrape")).toBe(true);
    expect(phaseEnabled(steps, "enrich")).toBe(false);
    expect(phaseEnabled(steps, "ipc_score")).toBe(true);
  });

  it("declarar so enrich mantem scrape e ipc_score desligados", () => {
    const steps = [{ phase: "enrich" }];
    expect(phaseEnabled(steps, "enrich")).toBe(true);
    expect(phaseEnabled(steps, "scrape")).toBe(false);
    expect(phaseEnabled(steps, "ipc_score")).toBe(false);
  });

  it("fluxo so com acoes nao roda fase nenhuma", () => {
    for (const steps of [
      [{ type: "email" }],
      [{ type: "email" }, { type: "wait" }, { type: "condition" }],
      [{ type: "notify" }, { type: "webhook" }, { type: "tag" }],
    ]) {
      for (const phase of ["scrape", "enrich", "ipc_score"] as const) {
        expect(phaseEnabled(steps, phase)).toBe(false);
      }
    }
  });

  it("formatos ja gravados sem phase continuam rodando todas as fases", () => {
    for (const steps of [
      [{ type: "source" }, { type: "enrich" }, { type: "filter" }, { type: "action" }],
      [{ type: "search" }, { type: "filter" }, { type: "enrich" }, { type: "email" }],
      [{ type: "segment" }, { type: "email" }],
      [{ type: "filter" }, { type: "email" }],
    ]) {
      for (const phase of ["scrape", "enrich", "ipc_score"] as const) {
        expect(phaseEnabled(steps, phase)).toBe(true);
      }
    }
  });
});

  // E041 / A-066: passo de ação (`email`) não liga fase nenhuma, então não
  // ressuscita a coleta; só a fase declarada por um passo de coleta vale.
  it("passo de acao nao declara fase e nao liga a coleta", () => {
    expect(declaredPhases([{ type: "email" }])).toEqual([]);
    const comColeta = [{ type: "scrape", phase: "scrape" }, { type: "email" }];
    expect(phaseEnabled(comColeta, "scrape")).toBe(true);
    expect(phaseEnabled(comColeta, "enrich")).toBe(false);
    expect(phaseEnabled([{ type: "email", phase: "enrich" }], "scrape")).toBe(false);
  });

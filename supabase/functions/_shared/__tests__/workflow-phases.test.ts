import { describe, expect, it } from "vitest";
import { declaredPhases, phaseEnabled } from "../workflow-phases.ts";

describe("declaredPhases", () => {
  it("devolve vazio para steps ausente, nulo ou nao-array", () => {
    expect(declaredPhases(undefined)).toEqual([]);
    expect(declaredPhases(null)).toEqual([]);
    expect(declaredPhases({})).toEqual([]);
    expect(declaredPhases("scrape")).toEqual([]);
  });

  it("ignora entradas sem phase, com phase nao-string ou que nao seja fase do pipeline", () => {
    expect(declaredPhases([{ label: "x" }, { phase: 42 }, null, "y"])).toEqual([]);
    expect(declaredPhases([{ phase: "envio" }, { phase: "ipc_score" }])).toEqual(["ipc_score"]);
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
    }
  });

  it("fluxo so com passos de acao nao roda nenhuma fase do pipeline", () => {
    const steps = [{ type: "email", config: {} }, { type: "wait", config: {} }];
    for (const phase of ["scrape", "enrich", "ipc_score"] as const) {
      expect(phaseEnabled(steps, phase)).toBe(false);
    }
  });

  it("passo de acao sem phase nao liga a coleta junto", () => {
    const steps = [{ type: "email" }, { phase: "ipc_score" }];
    expect(phaseEnabled(steps, "ipc_score")).toBe(true);
    expect(phaseEnabled(steps, "scrape")).toBe(false);
    expect(phaseEnabled(steps, "enrich")).toBe(false);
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
});

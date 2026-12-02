import { describe, expect, it } from "vitest";
import { qaRunKey } from "../qa-run-key.ts";

describe("qa-run-key (etapa 166)", () => {
  it("usa a chave pronta quando o CI manda run_key", () => {
    expect(qaRunKey({ kind: "unit", run_key: " ci-123 " })).toBe("ci-123");
  });

  it("monta a chave a partir do run_id do metadata", () => {
    expect(qaRunKey({ kind: "unit", suite: "app", round: 7, metadata: { run_id: "998877" } }))
      .toBe("998877|unit|app|7");
  });

  it("aceita run_id numerico", () => {
    expect(qaRunKey({ kind: "edge", metadata: { run_id: 998877 } })).toBe("998877|edge||");
  });

  it("aceita os nomes alternativos do identificador de execucao", () => {
    expect(qaRunKey({ kind: "e2e", metadata: { github_run_id: "1" } })).toBe("1|e2e||");
    expect(qaRunKey({ kind: "e2e", metadata: { workflow_run_id: "2" } })).toBe("2|e2e||");
  });

  it("a mesma execucao com a mesma suite da a mesma chave (reenvio nao duplica)", () => {
    const payload = { kind: "unit", suite: "app", round: 1, metadata: { run_id: "42" } };
    expect(qaRunKey(payload)).toBe(qaRunKey({ ...payload }));
  });

  it("suites diferentes da mesma execucao sao linhas diferentes", () => {
    const base = { kind: "unit", metadata: { run_id: "42" } };
    expect(qaRunKey({ ...base, suite: "app" })).not.toBe(qaRunKey({ ...base, suite: "edge" }));
  });

  it("sem identificador de execucao devolve null (insercao comum, como antes)", () => {
    expect(qaRunKey({ kind: "unit" })).toBeNull();
    expect(qaRunKey({ kind: "unit", metadata: {} })).toBeNull();
    expect(qaRunKey({ kind: "unit", run_key: "   " })).toBeNull();
    expect(qaRunKey({ kind: "unit", metadata: { run_id: "" } })).toBeNull();
  });

  it("nao deixa a chave estourar o limite da coluna", () => {
    const chave = qaRunKey({ kind: "unit", suite: "x".repeat(500), metadata: { run_id: "42" } });
    expect(chave).not.toBeNull();
    expect(chave!.length).toBe(200);
  });
});

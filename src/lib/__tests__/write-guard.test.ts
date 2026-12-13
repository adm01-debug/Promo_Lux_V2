import { describe, it, expect } from "vitest";
import { exigirLinhaGravada } from "../write-guard";

/**
 * Item 137 (onda 3): o PostgREST responde sucesso com zero linhas quando a RLS
 * barra a escrita. Sem o guard, a tela anuncia "salvo" sobre um dado inalterado.
 */
describe("exigirLinhaGravada", () => {
  it("nao reclama quando o banco devolveu a linha alterada", () => {
    expect(() => exigirLinhaGravada([{ id: "x" }])).not.toThrow();
  });

  it("falha quando a escrita afetou zero linhas (RLS barrou em silencio)", () => {
    expect(() => exigirLinhaGravada([])).toThrow(/permiss/i);
  });

  it("falha tambem quando a resposta veio sem representacao", () => {
    expect(() => exigirLinhaGravada(null)).toThrow(/permiss/i);
    expect(() => exigirLinhaGravada(undefined)).toThrow(/permiss/i);
  });

  it("usa a mensagem especifica do fluxo quando informada", () => {
    expect(() => exigirLinhaGravada([], "Sem permissao para excluir este modelo.")).toThrow(
      "Sem permissao para excluir este modelo.",
    );
  });
});

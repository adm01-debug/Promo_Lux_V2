/**
 * Etapa 098 -- o historico de nota so serve se os DOIS caminhos que trocam
 * `ipc_score` escreverem nele. O recalculo manual (action recalculate-scores)
 * ja gravava; o motor de workflow atualizava a nota e deixava a tabela vazia,
 * entao a tela de historico mentia sobre de onde a nota veio.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

const recalculo = ler("../index.ts");
const motor = ler("../execucao.ts");

describe("historico de nota ipc", () => {
  it("o recalculo manual grava com origem recalculo", () => {
    expect(recalculo).toContain('from("company_score_history")');
    expect(recalculo).toContain('origem: "recalculo"');
  });

  it("o motor grava com origem workflow", () => {
    expect(motor).toContain('from("company_score_history")');
    expect(motor).toContain('origem: "workflow"');
  });

  it("os dois guardam a nota anterior e a nova, nao so a nova", () => {
    for (const fonte of [recalculo, motor]) {
      expect(fonte).toContain("score_anterior");
      expect(fonte).toContain("score_novo");
    }
  });

  it("falha no historico nao desfaz a nota nem derruba o run", () => {
    expect(recalculo).toContain("score_history_insert_failed");
    expect(motor).toContain("score_history_insert_failed");
    // O insert vem depois do update e o resultado do update e o que decide.
    expect(motor.indexOf('from("company_score_history")')).toBeGreaterThan(
      motor.indexOf("const score = calculateIPCScore(company, criter);"),
    );
  });

  it("o motor so registra troca real, nao reescrita com a mesma nota", () => {
    expect(motor).toContain("if (company.ipc_score !== score) {");
  });

  it("erro ao gravar a nota de uma empresa nao interrompe o lote", () => {
    expect(motor).toContain("if (notaError) {");
    expect(motor).toContain("continue;");
  });
});

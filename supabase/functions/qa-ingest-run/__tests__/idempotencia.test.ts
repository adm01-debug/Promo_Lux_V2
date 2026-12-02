// Teste estrutural da ingestao de QA (etapa 166 / G22-6). A chave natural em si
// e testada em `_shared/__tests__/qa-run-key.test.ts`; aqui o que se garante e
// que a gravacao usa essa chave e que o erro do banco nao vaza para o cliente.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

describe("qa-ingest-run: idempotencia da ingestao", () => {
  it("grava com a chave natural da execucao", () => {
    expect(fonte).toContain('import { qaRunKey } from "../_shared/qa-run-key.ts";');
    expect(fonte).toContain("run_key: qaRunKey(r)");
  });

  it("usa upsert com conflito em run_key em vez de insert cego", () => {
    expect(fonte).toContain('.upsert(unicas, { onConflict: "run_key" })');
    expect(fonte).not.toMatch(/\.from\("qa_test_runs"\)\s*\.insert\(/);
  });

  it("deduplica chaves repetidas no mesmo corpo", () => {
    expect(fonte).toContain("const porChave = new Map<string, number>();");
  });

  it("nao devolve a mensagem crua do banco ao cliente", () => {
    const bloco = fonte.slice(fonte.indexOf("qa-ingest-run insert failed"));
    const resposta = bloco.slice(0, 400);
    expect(resposta).toContain('{ error: "insert_failed" }');
    expect(resposta).not.toContain("error.message");
  });

  it("mantem o detalhe no log da function", () => {
    expect(fonte).toContain('console.error("qa-ingest-run insert failed:", error);');
  });
});

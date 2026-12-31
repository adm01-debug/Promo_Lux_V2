// Teste estrutural do E038 item 1 (A-087): "Tentar Novamente" reenfileira.
//
// A tela gravava so `pending` em `scrape_jobs`; o `scrape-queue-worker` le
// apenas `scrape_queue`, entao a busca nova nunca rodava. A acao `retry` do
// proxy limpa o `external_id` do fornecedor antigo, devolve o job para
// `pending` pela maquina de estados (RETRY) e insere a tarefa na fila.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ParametrosAcao } from "../schema.ts";
import { podeGravar } from "../../_shared/domain/scrape-job-machine.ts";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

function blocoDoRetry(): string {
  const inicio = fonte.indexOf('if (action === "retry"');
  const fim = fonte.indexOf(
    'if (action === "delete" && req.method === "DELETE")',
  );
  expect(inicio, "a acao retry sumiu do gmaps-proxy").toBeGreaterThan(0);
  expect(fim, "a acao retry mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("gmaps-proxy?action=retry", () => {
  it("e aceita pelo contrato da query string", () => {
    expect(ParametrosAcao.safeParse({ action: "retry" }).success).toBe(true);
  });

  it("so aceita job cancelado ou falho (maquina de estados)", () => {
    expect(podeGravar("cancelled", "RETRY")).toBe(true);
    expect(podeGravar("failed", "RETRY")).toBe(true);
    expect(podeGravar("completed", "RETRY")).toBe(false);
    expect(podeGravar("running", "RETRY")).toBe(false);
  });

  it("limpa o external_id e devolve o job para pending", () => {
    const bloco = blocoDoRetry();
    expect(bloco).toContain("external_id: null");
    expect(bloco).toContain('status: "pending"');
    expect(bloco).toContain(
      'podeGravar(job.status as ScrapeJobStatus, "RETRY")',
    );
  });

  it("cria a linha em scrape_queue, a fila que o worker le", () => {
    const bloco = blocoDoRetry();
    expect(bloco).toContain('.from("scrape_queue")');
    expect(bloco).toContain("scrape_job_id: jobId");
    expect(bloco).toContain('status: "queued"');
    expect(bloco).toContain("next_run_at");
    expect(bloco).toContain('.select("id")');
  });

  it("valida organizacao e papel antes de reenfileirar", () => {
    const bloco = blocoDoRetry();
    expect(bloco).toContain('.eq("organization_id", userOrgId)');
    expect(bloco).toContain('hasMinRole(role, "sdr")');
    expect(bloco).toContain(
      "callerRoleIn(supabase, userId, job.organization_id)",
    );
  });

  it("a tela passa pelo proxy quando a busca tem fornecedor externo", () => {
    const tela = readFileSync(
      new URL("../../../../src/lib/api/execucoes.ts", import.meta.url),
      "utf8",
    );
    expect(tela).toContain("gmapsApi.retryJob(job.id)");
    expect(tela.indexOf("gmapsApi.retryJob(job.id)")).toBeLessThan(
      tela.indexOf("const orgId = organizacaoId ?? getActiveOrgId()"),
    );
    const cliente = readFileSync(
      new URL("../../../../src/lib/api/gmaps.ts", import.meta.url),
      "utf8",
    );
    expect(cliente).toContain('callProxy("retry", { method: "POST" }, { id })');
  });
});

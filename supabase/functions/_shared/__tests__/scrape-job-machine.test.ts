import { describe, expect, it } from "vitest";
import {
  ScrapeJobStateMachine,
  canTransitionScrapeJob,
  estadosDeOrigem,
  getNextScrapeJobStatus,
  podeGravar,
} from "../domain/scrape-job-machine.ts";

// Item 57: a maquina existia e ninguem a usava. Estes casos fixam o contrato
// que o worker passa a consultar antes de gravar o status do job.
describe("maquina de estados de scrape_jobs", () => {
  it("caminho feliz: pending -> running -> completed", () => {
    expect(getNextScrapeJobStatus("pending", "START")).toBe("running");
    expect(getNextScrapeJobStatus("running", "COMPLETE")).toBe("completed");
  });

  it("recusa pular a execucao", () => {
    expect(canTransitionScrapeJob("pending", "COMPLETE")).toBe(false);
    expect(podeGravar("pending", "COMPLETE")).toBe(false);
  });

  it("recusa ressuscitar job entregue", () => {
    expect(canTransitionScrapeJob("completed", "START")).toBe(false);
    expect(podeGravar("completed", "START")).toBe(false);
  });

  // A-059: `working` e `cancelled` existem no enum do banco e a maquina os
  // ignorava — o worker recusava gravar a conclusao e o job travava.
  it("conhece os estados reais do enum scrape_job_status", () => {
    expect(Object.keys(ScrapeJobStateMachine.states).sort()).toEqual([
      "cancelled",
      "completed",
      "failed",
      "pending",
      "running",
      "working",
    ]);
  });

  it("job entregue pelo fornecedor (working) consegue concluir e falhar", () => {
    expect(podeGravar("working", "COMPLETE")).toBe(true);
    expect(getNextScrapeJobStatus("working", "COMPLETE")).toBe("completed");
    expect(podeGravar("working", "FAIL")).toBe(true);
  });

  it("interromper vale nos tres estados que a tela oferece", () => {
    expect(estadosDeOrigem("CANCEL").sort()).toEqual([
      "pending",
      "running",
      "working",
    ]);
  });

  it("job interrompido nao volta sozinho", () => {
    expect(podeGravar("cancelled", "COMPLETE")).toBe(false);
    expect(podeGravar("cancelled", "START")).toBe(false);
    expect(podeGravar("cancelled", "RETRY")).toBe(true);
  });

  it("permite retentar depois de falha ou interrupcao", () => {
    expect(podeGravar("failed", "RETRY")).toBe(true);
    expect(estadosDeOrigem("RETRY").sort()).toEqual(["cancelled", "failed"]);
  });

  it("estado ilegivel nao bloqueia o worker", () => {
    expect(podeGravar(undefined, "START")).toBe(true);
  });

  it("todo estado tem configuracao", () => {
    for (const estado of Object.keys(ScrapeJobStateMachine.states)) {
      expect(
        ScrapeJobStateMachine.states[
          estado as keyof typeof ScrapeJobStateMachine.states
        ],
      ).toBeDefined();
    }
  });
});

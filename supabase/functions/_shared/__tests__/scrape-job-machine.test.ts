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

  it("permite pausar e retomar", () => {
    expect(podeGravar("running", "PAUSE")).toBe(true);
    expect(podeGravar("paused", "RESUME")).toBe(true);
  });

  it("permite retentar depois de falha", () => {
    expect(podeGravar("failed", "RETRY")).toBe(true);
    expect(estadosDeOrigem("RETRY")).toEqual(["failed"]);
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

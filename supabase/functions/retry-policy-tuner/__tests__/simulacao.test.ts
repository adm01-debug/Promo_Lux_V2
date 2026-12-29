// E162 (A-127): quando o ajuste automático de retentativa sugere mudança. A
// simulação usa sementes fixas, então o resultado é o mesmo em toda execução.
import { describe, expect, it } from "vitest";
import {
  carregarEdge,
  pedidoDoCron,
} from "../../_shared/__tests__/_shims/edge";

/** `falhas` registros com erro num total de `total`, na fila `scrape`. */
async function rodar(total: number, falhas: number) {
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  const amostra = Array.from({ length: total }, (_, i) => ({
    status: i < falhas ? "failed" : "success",
  }));
  banco.responder = (c) => {
    if (c.tabela === "automation_execution_logs") return { data: amostra };
    if (c.tabela === "web_scrape_queue") return { data: [] };
    if (c.tabela === "retry_policy_advisories")
      return { data: { id: "sugestao-1" } };
    return undefined;
  };
  const res = await handler(pedidoDoCron());
  const { results } = (await res.json()) as {
    results: Record<string, unknown>[];
  };
  return {
    scrape: results[0],
    web: results[1],
    sugestoes: banco.consultas.filter(
      (c) => c.tabela === "retry_policy_advisories",
    ),
  };
}

describe("retry-policy-tuner: simulação", () => {
  it("com menos de 50 execuções não sugere nada", async () => {
    const { scrape, web, sugestoes } = await rodar(49, 40);
    expect(scrape).toEqual({
      kind: "scrape",
      skipped: "insufficient_sample",
      sample: 49,
    });
    expect(web).toEqual({
      kind: "web",
      skipped: "insufficient_sample",
      sample: 0,
    });
    expect(sugestoes).toHaveLength(0);
  });

  it("sem falhas (50 execuções) não há o que melhorar", async () => {
    const { scrape, sugestoes } = await rodar(50, 0);
    expect(scrape).toMatchObject({
      no_improvement: true,
      current_rate: 1,
      sample: 50,
    });
    expect(sugestoes).toHaveLength(0);
  });

  it("com falha alta sugere mais tentativas e grava o ganho", async () => {
    const { scrape, sugestoes } = await rodar(100, 70);
    expect(scrape).toMatchObject({ kind: "scrape", advisory_id: "sugestao-1" });
    expect(sugestoes).toHaveLength(1);
    const dados = sugestoes[0].dados as {
      candidate_policy: { maxAttempts: number };
      observed_success_rate: number;
      candidate_success_rate: number;
      improvement_pp: number;
      confidence: number;
    };
    expect(dados.candidate_policy.maxAttempts).toBe(8);
    expect(dados.improvement_pp).toBeGreaterThanOrEqual(0.02);
    expect(dados.candidate_success_rate).toBeCloseTo(
      dados.observed_success_rate + dados.improvement_pp,
    );
    expect(dados.confidence).toBeGreaterThan(0.95);
  });
});

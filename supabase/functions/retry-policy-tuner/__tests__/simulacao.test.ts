<<<<<<< HEAD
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
=======
import { describe, expect, it } from 'vitest';
import {
  AMOSTRA_MINIMA,
  GANHO_MINIMO_PP,
  bootstrapPValue,
  candidatesFor,
  decidirRecomendacao,
  mulberry32,
  simulate,
  type Policy,
} from '../simulacao.ts';

const ATUAL: Policy = { maxAttempts: 6, baseDelaySecs: 5, maxDelaySecs: 300, jitterPct: 0.2 };

describe('retry-policy-tuner: amostra', () => {
  it('nao opina com menos de 50 execucoes', () => {
    const r = decidirRecomendacao(ATUAL, { sampleSize: AMOSTRA_MINIMA - 1, failureRate: 0.3 });
    expect(r).toEqual({ decidir: 'amostra_insuficiente', amostra: 49 });
  });

  it('opina a partir de 50 execucoes', () => {
    const r = decidirRecomendacao(ATUAL, { sampleSize: AMOSTRA_MINIMA, failureRate: 0.3 });
    expect(r.decidir).not.toBe('amostra_insuficiente');
  });
});

describe('retry-policy-tuner: simulacao deterministica', () => {
  it('mesma semente, mesmo resultado', () => {
    expect(simulate(ATUAL, 0.4, 500, 7)).toBe(simulate(ATUAL, 0.4, 500, 7));
  });

  it('mais tentativas nunca reduzem o sucesso', () => {
    const menos = simulate({ ...ATUAL, maxAttempts: 2 }, 0.5, 500, 1);
    const mais = simulate({ ...ATUAL, maxAttempts: 6 }, 0.5, 500, 1);
    expect(mais).toBeGreaterThan(menos);
  });

  it('sem falhas a taxa e 100%', () => {
    expect(simulate(ATUAL, 0, 200, 1)).toBe(1);
  });

  it('mulberry32 fica em [0,1)', () => {
    const rand = mulberry32(99);
    for (let i = 0; i < 100; i++) {
      const v = rand();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('retry-policy-tuner: sem melhora', () => {
  it('taxa de falha zero nao tem o que melhorar', () => {
    const r = decidirRecomendacao(ATUAL, { sampleSize: 500, failureRate: 0 });
    expect(r.decidir).toBe('sem_melhora');
  });

  it('falha total tambem nao melhora com mais retentativa', () => {
    const r = decidirRecomendacao(ATUAL, { sampleSize: 500, failureRate: 1 });
    expect(r.decidir).toBe('sem_melhora');
  });

  it('p-valor de ganho nenhum e alto', () => {
    expect(bootstrapPValue([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(1);
  });
});

describe('retry-policy-tuner: melhora real', () => {
  it('politica fraca com falha alta e substituida por uma com mais tentativas', () => {
    // Base de 2 tentativas a 55% de falha: cada tentativa extra vale ~25 pontos
    // percentuais, muito acima do ganho minimo de 2pp.
    const fraca: Policy = { maxAttempts: 2, baseDelaySecs: 5, maxDelaySecs: 300, jitterPct: 0.2 };
    const r = decidirRecomendacao(fraca, { sampleSize: 500, failureRate: 0.55 });
    expect(r.decidir).toBe('sugerir');
    if (r.decidir !== 'sugerir') return;
    expect(r.policy.maxAttempts).toBeGreaterThan(fraca.maxAttempts);
    expect(r.ganho_pp).toBeGreaterThanOrEqual(GANHO_MINIMO_PP);
    expect(r.p_valor).toBeLessThan(0.05);
    expect(r.taxa_candidata).toBeGreaterThan(r.taxa_atual);
  });

  it('politica ja no teto de tentativas nao ganha 2pp e nao opina', () => {
    // Com 6 tentativas a 55% de falha o sucesso ja e ~99%: nenhuma variante
    // consegue 2pp a mais, entao o tuner corretamente fica quieto.
    const r = decidirRecomendacao(ATUAL, { sampleSize: 500, failureRate: 0.55 });
    expect(r.decidir).toBe('sem_melhora');
  });

  it('ganho grande passa pelo bootstrap, mas ganho nao significativo e barrado', () => {
    // Bootstrap: 20 "vitorias" todas positivas d?o p ~ 0 (significativo); uma
    // serie majoritariamente negativa d? p alto, mesmo com media > 0.
    const vitoriasReais = Array.from({ length: 20 }, (_, i) => 0.25 + i * 0.001);
    const ruido = [...Array.from({ length: 15 }, () => -0.02), ...Array.from({ length: 5 }, () => 0.10)];
    expect(bootstrapPValue(vitoriasReais)).toBeLessThan(0.05);
    expect(bootstrapPValue(ruido)).toBeGreaterThanOrEqual(0.05);

    // E o decisor recusa ganho de 1pp, abaixo do minimo de 2pp, mesmo sendo
    // grande o bastante para o bootstrap "ver".
    expect(GANHO_MINIMO_PP).toBe(0.02);
    const r = decidirRecomendacao({ ...ATUAL, maxAttempts: 30 }, { sampleSize: 500, failureRate: 0.02 });
    expect(r.decidir).toBe('sem_melhora');
  });

  it('a recomendacao e deterministica com a mesma amostra', () => {
    const a = decidirRecomendacao(ATUAL, { sampleSize: 500, failureRate: 0.55 });
    const b = decidirRecomendacao(ATUAL, { sampleSize: 500, failureRate: 0.55 });
    expect(a).toEqual(b);
  });
});

describe('retry-policy-tuner: candidatos', () => {
  it('gera quatro variantes que nao quebram os limites minimos', () => {
    const c = candidatesFor({ maxAttempts: 2, baseDelaySecs: 1, maxDelaySecs: 60, jitterPct: 0.2 });
    expect(c).toHaveLength(4);
    for (const p of c) {
      expect(p.maxAttempts).toBeGreaterThanOrEqual(2);
      expect(p.baseDelaySecs).toBeGreaterThanOrEqual(1);
      expect(p.maxDelaySecs).toBeGreaterThanOrEqual(60);
    }
  });

  it('cada variante mexe em uma direcao diferente', () => {
    const c = candidatesFor(ATUAL);
    expect(c[0].maxAttempts).toBe(ATUAL.maxAttempts + 1);
    expect(c[3].maxAttempts).toBe(ATUAL.maxAttempts + 2);
    expect(c[2].maxAttempts).toBe(ATUAL.maxAttempts - 1);
    expect(c[2].maxDelaySecs).toBe(ATUAL.maxDelaySecs - 60);
  });
});
>>>>>>> cae29ee03 (test(fila): provar enfileiramento, alertas da DLQ e retentativa (E162))

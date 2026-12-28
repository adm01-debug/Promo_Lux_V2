/**
 * Simulacao e teste de significancia do auto-tuner de retry.
 *
 * Extraido de `retry-policy-tuner/index.ts:13-59` (etapa E162, A-127) sem
 * mudar comportamento nem semente. O tuner so sugere mudanca de politica
 * quando a simulacao mostra ganho real — e o que impede a cron de mexer na
 * fila de producao por causa de ruido amostral.
 *
 * Regras preservadas:
 *   - amostra menor que 50 execucoes: nao opina (`insufficient_sample`);
 *   - ganho menor que 2 pontos percentuais: nao opina (`no_improvement`);
 *   - p-valor do bootstrap >= 0.05: nao opina (`no_improvement`).
 */

export type Policy = {
  maxAttempts: number;
  baseDelaySecs: number;
  maxDelaySecs: number;
  jitterPct: number;
};

export const AMOSTRA_MINIMA = 50;
export const GANHO_MINIMO_PP = 0.02;
export const P_VALOR_MAXIMO = 0.05;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fracao de tentativas que terminam em sucesso com a politica dada. */
export function simulate(policy: Policy, failureRate: number, trials: number, seed: number): number {
  const rand = mulberry32(seed);
  let ok = 0;
  for (let t = 0; t < trials; t++) {
    for (let a = 0; a < policy.maxAttempts; a++) {
      if (rand() >= failureRate) {
        ok++;
        break;
      }
    }
  }
  return ok / trials;
}

/** Fracao de reamostragens bootstrap em que o candidato nao supera o atual. */
export function bootstrapPValue(candidateWins: number[], iterations = 1000): number {
  const rand = mulberry32(42);
  let ge = 0;
  const n = candidateWins.length;
  if (n === 0) return 1;
  for (let i = 0; i < iterations; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) sum += candidateWins[Math.floor(rand() * n)];
    if (sum / n <= 0) ge++;
  }
  return ge / iterations;
}

/** Quatro variantes da politica atual, nas quatro direcoes que o tuner testa. */
export function candidatesFor(current: Policy): Policy[] {
  return [
    { ...current, baseDelaySecs: Math.max(current.baseDelaySecs - 1, 1), maxAttempts: current.maxAttempts + 1 },
    { ...current, baseDelaySecs: current.baseDelaySecs + 1, maxDelaySecs: current.maxDelaySecs + 60 },
    {
      ...current,
      maxAttempts: Math.max(current.maxAttempts - 1, 2),
      maxDelaySecs: Math.max(current.maxDelaySecs - 60, 60),
    },
    { ...current, maxAttempts: current.maxAttempts + 2 },
  ];
}

export type Recomendacao =
  | { decidir: 'amostra_insuficiente'; amostra: number }
  | { decidir: 'sem_melhora'; taxa_atual: number }
  | {
      decidir: 'sugerir';
      policy: Policy;
      taxa_atual: number;
      taxa_candidata: number;
      ganho_pp: number;
      p_valor: number;
    };

export function decidirRecomendacao(
  current: Policy,
  taxa: { sampleSize: number; failureRate: number },
  trials = 500,
): Recomendacao {
  if (taxa.sampleSize < AMOSTRA_MINIMA) {
    return { decidir: 'amostra_insuficiente', amostra: taxa.sampleSize };
  }

  const atual = simulate(current, taxa.failureRate, trials, 1);
  let melhor: { policy: Policy; taxa: number; ganho: number; p: number } | null = null;

  for (const candidata of candidatesFor(current)) {
    const taxaCand = simulate(candidata, taxa.failureRate, trials, 1);
    const ganho = taxaCand - atual;
    const vitorias: number[] = [];
    for (let k = 0; k < 20; k++) {
      vitorias.push(
        simulate(candidata, taxa.failureRate, 100, 100 + k) -
          simulate(current, taxa.failureRate, 100, 100 + k),
      );
    }
    const p = bootstrapPValue(vitorias);
    if (ganho >= GANHO_MINIMO_PP && p < P_VALOR_MAXIMO && (!melhor || ganho > melhor.ganho)) {
      melhor = { policy: candidata, taxa: taxaCand, ganho, p };
    }
  }

  if (!melhor) return { decidir: 'sem_melhora', taxa_atual: atual };
  return {
    decidir: 'sugerir',
    policy: melhor.policy,
    taxa_atual: atual,
    taxa_candidata: melhor.taxa,
    ganho_pp: melhor.ganho,
    p_valor: melhor.p,
  };
}
# ADR-030 - As rodadas 36 e 40 sao simulacao, nao medicao de producao

- **Status:** aceito
- **Data:** 2026-01-02
- **Contexto:** Etapa E194 do plano de execucao 2026-12-25

## Contexto

Dois "preflight" do repositorio sao frequentemente citados em relatorios como se
tivessem medido o comportamento real do sistema:

- `scripts/gen-round36-preflight.ts` - motor Instagram/Apify.
- `scripts/mc-r40-preflight.ts` - politica de resiliencia pos-hardening.

Nenhum dos dois faz chamada de rede. Isso ja gerou leitura errada do resultado
(os numeros foram tratados como "estado atual do sistema" quando sao apenas o
comportamento de um modelo).

## Decisao

Registrar publicamente o que cada script faz, para que o numero gerado nunca mais
seja confundido com medicao de producao.

### `gen-round36-preflight.ts` (rodada 36, Instagram/Apify)

- Monte Carlo **deterministico**: PRNG `mulberry32` com seed fixa `3636`.
- 600 cenarios gerados em memoria; nenhuma chamada a Apify, Instagram ou banco.
- Taxonomia de falha modelada a mao: `actor_timeout`, `rate_limit_429`,
  `ig_challenge`, `actor_run_failed`, `dataset_empty`, `network_timeout`.
- Gate declarado no proprio arquivo: `successRate >= 0.85`, `dlqRate <= 0.15`,
  `p95_backoff <= 600s`.
- **O que ele prova:** que a politica de retry/DLQ desenhada resiste a esta
  taxonomia de falha, sob esta distribuicao.
- **O que ele NAO prova:** taxa de falha real do Apify, se o `ig_challenge`
  ocorre na frequencia modelada, nem latencia real dos actors.

### `mc-r40-preflight.ts` (rodada 40, resiliencia)

- Usa o simulador de producao: `simulateScenario`, `DEFAULT_POLICY`,
  `DEFAULT_BREAKER_SIM` (`src/lib/resilience/simulator`).
- Cenarios vem de `generateScenarios()` (`src/lib/resilience/scenarios`), que
  **fixa 300 cenarios** - o script nunca pediu 500 apesar do que alguns
  relatorios afirmam.
- Seed `4040`, 200 trials por cenario.
- **O que ele prova:** consistencia interna do simulador contra os limiares de
  `DEFAULT_THRESHOLDS`; e o mesmo motor que roda nos testes.
- **O que ele NAO prova:** SLA real, taxa de DLQ real ou tempo de resolucao
  real. O simulador e um modelo do sistema, nao um coletor de metricas.

## Consequencias

- Relatorio que citar qualquer um dos dois deve dizer "simulacao" e informar a
  seed, nunca "medido", "verificado em producao" ou "estado atual".
- Numero de producao continua vindo de `public/reports/current.json`
  (ver `public/reports/README.md`) e das RPCs de status.
- Comparar o resultado de uma rodada com a anterior so faz sentido com a mesma
  seed; mudar a seed muda a populacao de cenarios.

## Reavaliar quando

- Existir coletor de metricas reais de Apify/Instagram (taxa de 429 e de
  `ig_challenge` por janela), o que permitiria calibrar a taxonomia do round36.
- `generateScenarios` passar a aceitar contagem configuravel; nesse caso o
  comentario "300" acima precisa ser revisto.

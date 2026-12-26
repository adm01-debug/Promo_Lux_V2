# `public/reports/` — artefatos de simulação

**Nada aqui é medição de produção.** Todos os arquivos são saída de scripts que **simulam** cenários
(`src/lib/resilience/simulator`), executam preflight de QA ou guardam resultado de uma rodada de engenharia
antiga (R18 a R40, 2025). Nenhum é lido para decidir negócio; servem para o painel de monitoramento mostrar
o retrato de uma rodada e para o histórico do que foi testado.

Levantado em **2026-01-02** (E194 / A-169).

## Quem gera o quê

| Arquivo | Gerador | Natureza |
|---|---|---|
| `round18-preflight.json` | `scripts/gen-round18-preflight.ts` | simulação (Monte Carlo scrape + web) |
| `round19-preflight.json`, `round19-validation.json` | `scripts/gen-round19-preflight.ts`, `scripts/gen-round19-validation.ts` | simulação |
| `round20-validation.json` | `scripts/gen-round20-validation.ts` | simulação |
| `round21-preflight.json` | `scripts/gen-round21-preflight.ts` | simulação |
| `round24-preflight.json` | `scripts/gen-round24-preflight.ts` | simulação |
| `round25-preflight.json` | `scripts/gen-round25-preflight.ts` | simulação |
| `round26-preflight.json` | `scripts/gen-round26-preflight.ts` | simulação |
| `round27-qa-preflight.json`, `round27-qa-validation.json` | `scripts/gen-round27-qa-preflight.ts` | preflight de QA |
| `round28-preflight.json` | `scripts/gen-round28-preflight.ts` | simulação |
| `round29-preflight.json` | `scripts/gen-round29-preflight.ts` | simulação |
| `round36-instagram-preflight.json` | `scripts/gen-round36-preflight.ts` | simulação (Instagram) |
| `web-scrape-baseline.json`, `web-scrape-current.json`, `web-scrape-round17.json` | `scripts/gen-web-scrape-reports.ts` | simulação de web-scrape |
| `baseline.json`, `current.json` | `scripts/gen-legacy-baseline.ts`, `scripts/gen-current-report.ts` | simulação (requer `bun`) — gerados em 2026-01-02 |

## `baseline.json` e `current.json` (gerados em 2026-01-02)

Os painéis `MonteCarloReportPanel.tsx` e `ResilienceReport.tsx` mostravam o estado vazio porque esses dois
arquivos nunca tinham sido gerados. Gerados agora:

```bash
export PATH="$HOME/.local/bin:$PATH"   # o bun instalado na máquina não está no PATH padrão
bun scripts/gen-legacy-baseline.ts     # -> public/reports/baseline.json
bun scripts/gen-current-report.ts      # -> public/reports/current.json
```

Resultado: sucesso médio **73,3%** na política legada (30/3600/5) contra **75,1%** na otimizada (5/300/6),
**300 cenários** (o script pede 500, mas `generateScenarios` devolve 300 fixos). São simulações — valem para comparar política, não como taxa de entrega real.

Regerar depois de mudar `src/lib/resilience/simulator.ts` ou `scenarios.ts`.

## Não publicar como resultado

O PDF `docs/AUDITORIA_FINAL_LUX_IA.pdf` e os textos de auditoria de 2025 estão marcados como **superados**.
Este diretório não é publicado como relatório oficial.
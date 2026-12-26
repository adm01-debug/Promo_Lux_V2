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
| `baseline.json`, `current.json` | `scripts/gen-legacy-baseline.ts`, `scripts/gen-current-report.ts` | **nunca gerados** — ver abaixo |

## O que está quebrado (pendente, não corrigido em E194)

Os dois painéis `src/components/lux/monitoring/MonteCarloReportPanel.tsx:37` e
`src/components/lux/monitoring/ResilienceReport.tsx:117` instruem a gerar
`public/reports/baseline.json` e `public/reports/current.json`. Esses dois geradores usam **`Bun.write`** e o
repositório não tem Bun (`which bun` → nada, sem `bun.lockb`), então o estado vazio dos painéis é o estado
normal de hoje. Para sair desse estado: trocar `Bun.write` por `node:fs` nos dois scripts e rodar com
`npx tsx`. Não foi feito em E194 porque é mudança de código, fora do escopo de documentação.

## Não publicar como resultado

O PDF `docs/AUDITORIA_FINAL_LUX_IA.pdf` e os textos de auditoria de 2025 estão marcados como **superados**.
Este diretório não é publicado como relatório oficial.
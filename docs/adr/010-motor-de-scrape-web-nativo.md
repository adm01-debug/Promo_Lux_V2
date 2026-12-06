# ADR-010: Motor de scrape web nativo (Opção C)

## Status

Aceito — documento escrito em 2026-12-07 para preencher a lacuna. O ADR era citado pelo
`011-round17-baseline.md:7,51` desde a rodada #17, mas o arquivo nunca existiu (`ls docs/adr/` não tinha `010`).
Este texto descreve o motor **que já está em produção**, não uma decisão nova.

## Contexto

A coleta de dado público de site de cliente e de empresa-alvo começou terceirizada (Firecrawl e o serviço
externo de scraping). Terceirizar significa: custo por página, dado do cliente saindo do ambiente e limite de
vazão imposto por terceiro. A `docs/AUDITORIA_FIRECRAWL.md` avaliou a troca; a opção escolhida foi a
**Opção C**, motor próprio dentro do Supabase, reaproveitando a fila, a DLQ e a observabilidade que o sistema
já tinha para outros workers.

## Decisão

O scrape roda como fila própria, com seis edge functions e estado no banco:

| Peça                  | Papel                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------- |
| `web-scrape-enqueue`  | valida o pedido e coloca a tarefa na fila                                                |
| `web-scrape-worker`   | consome a fila via `claim_web_scrape_tasks`, busca a página e grava `web_scrape_results` |
| `web-scrape-extract`  | extrai título, descrição, markdown e links do resultado já gravado                       |
| `web-scrape-status`   | devolve o andamento ao painel                                                            |
| `scrape-queue-worker` | segunda fila (`scrape-queue`), para o job de raspagem contínua                           |
| `export-scrape-job`   | exporta o resultado do job                                                               |

Regras que a decisão fixou:

1. **Fila com reivindicação atômica** — `claim_web_scrape_tasks` marca a tarefa para um worker; dois workers não
   pegam a mesma página. `complete_web_scrape_task`, `fail_web_scrape_task` e `defer_web_scrape_task` fecham o
   ciclo, com reagendamento em vez de perda.
2. **Extração separada da coleta** — o worker só busca e grava; a extração é passo próprio
   (`web_scrape_extract_enabled`), para não repetir a requisição quando só a extração precisa mudar.
3. **Observabilidade compartilhada** — a mesma DLQ e os mesmos snapshots de saúde dos outros workers; a rodada
   #17 acrescentou o discriminador `queue_kind`, o `capture_web_dlq_health_snapshots` e uma verificação de
   regressão horária (`fn_web_scrape_regression_check`, job `round19-web-scrape-regression-1h`).
4. **Segurança** — as funções de fila são `SECURITY DEFINER` e não são executáveis por `anon`/`authenticated`;
   a guarda centralizada (`20261206120000`) mantém a lista e o teste `guard-centralizado-aplicado.test.ts`
   impede que uma função nova entre sem passar pela lista.

## Consequências

- **Positivo**: sem custo por página e sem dado do cliente saindo do ambiente.
- **Positivo**: reusa o que já existia (DLQ, snapshots, alertas) em vez de criar um segundo sistema de fila.
- **Negativo**: o motor é nosso — bloqueio de site, mudança de HTML e limite de vazão passam a ser problema
  interno, o que motivou o auto-tuning de retry e os alertas da rodada #17.
- **Risco**: sem rotação de IP e sem renderização de página dinâmica como um serviço pago faria; o resultado é
  pior em site que exige JavaScript. Mitigação atual: `web-scrape-extract` tolera HTML parcial.

## Referências

- `docs/AUDITORIA_FIRECRAWL.md` (avaliação das opções; pendência de escolha no item N12 do mapa de reverificação)
- `docs/adr/011-round17-baseline.md` (observabilidade adicionada em cima deste motor)
- `supabase/functions/web-scrape-worker/index.ts`, `web-scrape-extract/index.ts`

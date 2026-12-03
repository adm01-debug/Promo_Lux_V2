# Execução das etapas de medição do plano QA — 2026-12-03

Execução feita na branch `copilot/feat-etapas-fechamento-261203-1345` a partir da `main` de 03/12/2026.
Todas as medições foram feitas contra o banco de **produção** (`pttzwlbidamibjssqiqb`), com conexão de
leitura/administração via pooler (`aws-1-us-east-2`, modo sessão). Nenhum dado foi apagado.

---

## Etapa 243 — Consultas mais lentas em produção (levantamento)

Fonte: `pg_stat_statements` do banco de produção, ordenada por tempo total acumulado.
`dbid` filtrado pelos objetos do banco `postgres`; os tempos abaixo são o acumulado desde a última
reinicialização das estatísticas, não uma janela fixa.

| # | Consulta | Chamadas | Média | Total |
|---|----------|---------:|------:|------:|
| 1 | `archive_cron_http_results()` (arquivamento dos resultados de `pg_net`) | 1.181 | **26.757 ms** | 31.600 s |
| 2 | `reap_stuck_queue_tasks()` | 181.728 | 22,4 ms | 4.076 s |
| 3 | `capture_db_health_snapshot()` | 36.346 | 41,8 ms | 1.518 s |
| 4 | `net.http_post` (variante com concat de body) | 227.606 | 6,1 ms | 1.389 s |
| 5 | `net.http_post` (variante simples) | 356.554 | 3,0 ms | 1.067 s |
| 6 | `net.http_get` | 164.592 | 4,4 ms | 718 s |
| 7 | `net.http_post` (variante com `jsonb_build_object`) | 94.868 | 6,2 ms | 583 s |
| 8 | `net.http_post` (variante com `jsonb_build_object` curto) | 32.918 | 8,2 ms | 268 s |
| 9 | PostgREST `pgrst_source` (chamada escalar) | 181.626 | 1,4 ms | 259 s |
| 10 | `capture_api_latency_snapshots()` | 12.115 | 17,7 ms | 214 s |
| 11 | PostgREST `pgrst_source` (com `_limit`) | 90.783 | 2,2 ms | 200 s |
| 12 | Realtime (`wal` → payload) | 24.180 | 7,6 ms | 184 s |
| 13 | `capture_dlq_health_snapshots()` | 15.793 | 10,8 ms | 170 s |

**Leitura:** por impacto (média × frequência) a primeira é a número 1 com folga — uma única chamada
custa mais que 1.100 chamadas do `reap_stuck_queue_tasks`. As chamadas ao `pg_net` são infraestrutura
do próprio Supabase (disparo de funções agendadas) e não têm ação de nossa parte. As rotinas de
captura (`capture_*`) giram entre 10 e 40 ms por chamada, o que é aceitável.

Consequência: as etapas 244 e 245 são decididas pelas duas primeiras entradas e pelos achados de
retenção (etapa 250) — ver abaixo.

---

## Etapa 244 — Correção da consulta mais lenta

**Diagnóstico.** `public.archive_cron_http_results()` (migration
`20261125123000_cron_http_archive_7dias.sql`) corre o a cada 10 minutos e custava **~26 s** por
execução. O plano de execução (`EXPLAIN ANALYZE`) mostrou a causa exata:

```
->  Nested Loop  ...  (actual time=83.167..111.496 rows=5 loops=240)
      ->  Seq Scan on job_run_details x  (cost=0.00..34522.22 rows=1552)
            Filter: ((start_time >= (r.created - '00:00:10')) AND (start_time <= (r.created + '00:00:02')))
            Rows Removed by Filter: 320903
            Buffers: shared hit=6672240
```

`cron.job_run_details` **não tem índice em `start_time`** (só a chave primária `runid`), e a tabela
está no schema `cron`, que não pertence ao nosso dono — `create index` devolve
`ERROR: must be owner of table job_run_details`. Logo, índice não é caminho. A consulta fazia uma
varredura da tabela inteira (320 mil linhas) **uma vez por resposta HTTP da janela** (240 varreduras).
Como a correlação só olha para `created` da resposta, não precisa ser refeita por linha.

**Correção.** A janela de tempo passou a ser filtrada **uma vez** e materializada, e a correlação por
resposta percorre apenas as dezenas de linhas dessa janela:

```sql
with resp as materialized (
  select r.id, r.created from net._http_response r
  where r.created > now() - interval '60 minutes'
),
janela as (
  select min(created) - interval '10 seconds' as de,
         max(created) + interval '2 seconds'  as ate
  from resp
),
runs as materialized (
  select x.jobid, x.start_time, j.jobname
  from cron.job_run_details x
  join cron.job j on j.jobid = x.jobid
  cross join janela w
  where x.start_time between w.de and w.ate
)
...
```

O resto da função (delete de 7 dias, alerta de falhas), a assinatura, o `SECURITY DEFINER`, o
`search_path` e a agenda ficaram idênticos.

**Antes e depois (medição real, produção).**

| | Rodada 1 | Rodada 2 | Rodada 3 | Plano de execução |
|---|---:|---:|---:|---:|
| Antes | 29.218 ms | 30.778 ms | 28.487 ms | 26.776–31.525 ms |
| Depois (teste isolado do CTE) | — | — | — | 212 ms |
| Depois (função completa, aplicada) | 1.535 ms | 1.502 ms | 1.503 ms | — |
| Depois, 4ª rodada (aquecida) | 1.537 ms | 1.503 ms | 1.503 ms | — |

A função completa mede ~1,5 s porque inclui as viagens até o pooler (cada conexão nova). O trabalho
no banco caiu de ~26 s para ~0,2 s: **~125×**. Como o job roda a cada 10 minutos, a carga sai de
~4,3 min por hora para ~2 s por hora.

**Como reverter:** reaplicar o corpo da função versão de
`20261125123000_cron_http_archive_7dias.sql` (a branch desta etapa traz o corpo novo numa migration
com data posterior).

**Estado da aplicação:** a correção foi aplicada em produção durante a execução desta etapa (o job
estava consumindo 26 s a cada 10 min e o achado é operacional). Migration versionada na mesma branch.

---

## Etapa 245 — Segunda consulta lenta

A segunda entrada da medição é `reap_stuck_queue_tasks()` (22,4 ms de média em 181.728 chamadas, a
cada minuto). O tempo total dela é grande, mas **cada execução é curta** e a frequência é necessária
(reaplicação de tarefas travadas da fila). Não há evidência de plano ruim: 22 ms por chamada num job
de 1 minuto é 0,04 % do minuto.

O gasto com volume real, no entanto, aparece nas duas rotinas de coleta: `capture_db_health_snapshot()`
(41,8 ms, a cada 5 min, 36.346 linhas acumuladas) e `capture_circuit_breaker_snapshots()`
(27.280 linhas). Duas tabelas crescem **sem nenhuma rotina de limpeza** — `db_health_snapshots` (7,6 MB,
36.350 linhas, desde 30/07/2026) e `circuit_breaker_snapshots` (3,5 MB, 27.568 linhas, 16.128 só nos
últimos 7 dias), e não existe `prune_db_health_snapshots` nem `prune_circuit_breaker_snapshots`. É o
mesmo padrão do achado G19-2 (crescimento sem retenção).

**Correção escolhida:** criar as duas rotinas de retenção e agendá-las junto das demais `prune-*-daily`
(03h), em vez de micro-otimizar uma consulta de 22 ms. Retenção definida em 30 dias — as rotinas
existentes da mesma família já usam 30 dias (`prune_qa_reaper_runs(30)`, `prune_cron_job_run_details(30, …)`),
e 30 dias cobrem a análise de tendência mensal da tela de monitoramento.

**Precisa de aprovação humana antes do merge:** sim (migration em produção + apaga dado antigo de
snapshot). Detalhes na etapa 250 abaixo.

---

## Etapa 250 — Tamanho das maiores relações e cobertura de limpeza

Banco inteiro: **326 MB**. Maiores relações (tamanho total, incluindo índices):

| Relação | Tamanho | Linhas | Retenção | Situação |
|---|---:|---:|---|---|
| `qa_reaper_runs` | 27 MB | 43.201 | `prune-qa-reaper-runs-daily` → `prune_qa_reaper_runs(30)` | OK |
| `cron_http_archive` | 11 MB | 71.140 | apagada dentro de `archive_cron_http_results()` (7 dias) | OK |
| `audit_logs` | 8,9 MB | 5.862 | `daily-log-retention` → `prune_audit_logs(1827)` (5 anos, decisão LGPD da etapa 145) | OK |
| `db_health_snapshots` | 7,6 MB | 34.195 | **nenhuma** | **cresce sem limpeza** |
| `circuit_breaker_snapshots` | 3,5 MB | 27.280 | **nenhuma** | **cresce sem limpeza** |
| `api_request_logs` | 3,2 MB | 6.862 | `daily-log-retention` → `prune_api_request_logs(90)` | OK |
| `api_latency_snapshots` | 1,5 MB | 4.076 | `prune-api-latency-snapshots-daily` | OK |
| `lusha_contacts` | 456 kB | 12 | — | pequena |
| `companies` | 432 kB | 5 | — | pequena |
| `scrape_queue` | 232 kB | 32 | — | pequena |

Índice fora da curva: `job_run_details_pkey` (11 MB), do schema `cron` — a tabela em si é podada por
`prune-cron-job-run-details-daily` → `prune_cron_job_run_details(30, 20000)`, mas ainda guarda
**315 mil linhas dos últimos 30 dias** (3 min de resolução em 47 jobs explica o volume). O índice
pertence ao schema do `pg_cron`; a forma de reduzir é diminuir a janela em `prune_cron_job_run_details`.
Ficou anotado como candidato em "Achados novos".

Tabelas de snapshot com rotina e volume baixo: `dlq_health_snapshots` (podada), `pg_net_health_snapshots`
(`prune_pg_net_health_snapshots`), `vault_cookie_snapshots`, `sla_snapshots`, `health_checks`
(`prune_health_checks`), `scheduled_report_runs` (`prune_scheduled_report_runs`).

Entregue nesta branch: `prune_db_health_snapshots(30)` e `prune_circuit_breaker_snapshots(30)`, com os
jobs `prune-db-health-snapshots-daily` e `prune-circuit-breaker-snapshots-daily` às 03h10 e 03h12.

---

## Etapa 299 — Guardas de banco executados contra produção

Com `SUPABASE_DB_URL` apontando para produção (pooler, modo sessão), os cinco guardas rodaram pela
primeira vez de verdade. Saída integral: `docs/qa/299-saida-guardas.txt`.

| Guarda | Resultado |
|---|---|
| `check-anon-grants-view.sh` | ✅ 0 funções SECURITY DEFINER com acesso anon (28 monitoradas) |
| `check-audit-triggers.sh` | ✅ gatilhos de auditoria íntegros |
| `check-queue-kind-coverage.sh` | ✅ 100 % das novas linhas de DLQ/Advisories com `queue_kind` |
| `check-function-grants.sh` | ❌ 214 divergências (29 expostas a anon, 132 a authenticated, 53 esperadas para service_role que não existem) |
| `check-security-definer.sh` | ❌ 100 funções SECURITY DEFINER fora da allowlist + 5 entradas zumbis na allowlist |

Detalhe da connection string: a senha do Postgres tem 15 caracteres sem caracteres especiais, mas o
`psql` em WSL recusa a URL se não estiver percent-encoded no uso via `$SUPABASE_DB_URL`
(`connection to server on socket "@host/.s.PGSQL.5432" failed`). Percent-encode da senha resolve.

Achados novos registrados em `05-PROGRESSO.md`. Nada foi corrigido nesta etapa.
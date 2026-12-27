# Runbook — Disaster Recovery

**Última atualização:** 2026-12-23 (seção 0.1 medida contra o banco; seções 1 e 2 conferidas em 2026-12-17)
**Alvo:** RPO ≤ 15 min · RTO ≤ 30 min

## 0. Diagnóstico inicial (30 s)

```bash
curl -s -H "Authorization: Bearer $ADMIN_JWT" \
  https://<project>.functions.supabase.co/system-recovery-status | jq
```

Ou via SQL (com service_role):

```sql
SELECT public.system_recovery_health();
```

O payload traz: crons ativos + última execução, backlog das filas, DLQs pendentes, idade dos snapshots.

## 0.1. Ponto de recuperação (PITR / WAL)

Medido em produção em **2026-12-23**: o WAL está sendo arquivado sem falha
(`pg_stat_archiver`: 105.637 segmentos, `failed_count = 0`,
`archive_mode = on`, `archive_timeout = 120s`). É isso que permite o Supabase
oferecer restauração a qualquer minuto dentro da janela do plano. Os snapshots
diários e a janela de PITR **são lidos da API de gestão do Supabase** — o banco não
expõe por SQL, mas a API sim.

**Medido em 2026-12-27** (`GET /v1/projects/pttzwlbidamibjssqiqb/database/backups`):

| Campo da API | Valor real | O que significa |
| --- | --- | --- |
| `backups` | **8 snapshots físicos, todos `COMPLETED`**, de 2026-12-20 a 2026-12-27 | um por dia, às ~07:53 UTC |
| `walg_enabled` | `true` | o WAL é arquivado |
| `pitr_enabled` | **`false`** | **não há ponto-no-tempo**: só os snapshots diários |
| `region` | `us-east-2` | Ohio, EUA |
| plano da organização | `pro` | lido em `/v1/organizations/xrrhvlfxuodojrxnebjr` |

**Consequência para o negócio:** o RPO real é de **até 24 horas** (perda máxima = dado
criado desde o último snapshot das 07:53 UTC), não os 15 minutos que o §6 simulava.
E a retenção é de **7 dias**: um dado apagado continua existindo em backup por 7 dias.
Se o negócio precisa de RPO de minutos ou de 90 dias de retenção, é decisão de custo do
dono (contratar PITR / retenção estendida) — **não resolvido aqui**.

Regra prática: enquanto `archive_mode = on` e `failed_count` ficar em 0, o RPO
de minutos é atingível. `failed_count` subindo sinaliza risco — abrir chamado
no Supabase antes de qualquer deploy grande.

```sql
SELECT archived_count, failed_count, last_archived_time, last_failed_time
FROM pg_stat_archiver;
```

## 1. Rehidratação de crons

```sql
-- Auditar crons desatualizados (>1h sem executar)
SELECT j.jobname, j.schedule, r.start_time, r.status
FROM cron.job j
LEFT JOIN LATERAL (
  SELECT start_time, status FROM cron.job_run_details
  WHERE jobid = j.jobid ORDER BY start_time DESC LIMIT 1
) r ON true
WHERE j.active = true
  AND (r.start_time IS NULL OR r.start_time < now() - interval '1 hour');

-- Rearmar um cron: guarde o comando ANTES de desagendar, senão ele se perde.
-- (o nome do job está na coluna jobname da consulta acima)
SELECT jobname, schedule, command FROM cron.job WHERE jobname = '<jobname>';

-- Reagendar com o mesmo comando (cron.schedule substitui o job de mesmo nome):
SELECT cron.schedule('<jobname>', '<schedule>', $cmd$<command copiado acima>$cmd$);

-- Se o job SUMIU da cron.job (não há o que copiar), ele é recriado replicando a
-- migration que o agendou. Para descobrir qual é, procure pelo nome do job nas
-- migrations do repositório — cada uma traz o `cron.schedule` completo:
--   rg -l "<jobname>" supabase/migrations/
```

## 2. Drenagem de DLQ

Rode pelo **painel SQL do Supabase** (conexão `service_role`) ou por uma Edge
Function com a chave de serviço. Nesse caminho as três funções drenam **todas as
organizações** de uma vez — é para isso que serve o desastre. Chamadas com sessão
de usuário continuam limitadas ao que aquela pessoa administra.

```sql
-- DLQ legada (scrape). Devolve integer: quantos itens voltaram para a fila.
--   replay_dead_letter_batch(_organization_id uuid DEFAULT NULL, _limit integer DEFAULT 500)
SELECT public.replay_dead_letter_batch(NULL, 500);

-- DLQ web. Devolve jsonb {replayed_count, dlq_ids}. A funcao tem CINCO
-- argumentos (nao existe variante de dois):
--   replay_web_dead_letter_batch(p_organization_id uuid, p_dlq_ids uuid[],
--                                p_limit integer, p_actor uuid, p_reason text)
SELECT public.replay_web_dead_letter_batch(NULL, NULL, 500, NULL, 'disaster_recovery');

-- DLQ do Instagram. Devolve jsonb {replayed, skipped_active, ...}; o limite e
-- travado em 500 por chamada.
SELECT public.replay_instagram_dead_letter_batch(NULL, NULL, 500, NULL, 'disaster_recovery');
```

> Antes de 2026-12-17 as três exigiam `auth.uid()` e respondiam "Não
> autenticado" no painel SQL, sem caminho nenhum para drenar a fila inteira
> (item A-161). Hoje o portão é `public.assert_service_or_admin()`.

Repetir em batches de 500 até `dlq_*_pending = 0`. Throughput observado: ~2.500 tasks/min por worker × 5 workers.

## 3. Validação pg_net

```sql
SELECT public.pg_net_health(24);
```

Se `error_rate_pct > 5` ou `backlog_pending > 100`: consultar `net._http_response` últimos 30 min para identificar endpoint problemático.

## 4. Reautenticação service_role

Após rotação, invocar edge critical uma vez para validar:

```bash
curl -X POST -H "Authorization: Bearer $SERVICE_ROLE" \
  https://<project>.functions.supabase.co/health
```

## 5. Checklist RPO/RTO

- [x] Backups automáticos ativos — **medido em 2026-12-27**: 8 snapshots `COMPLETED`, o mais
  recente com < 24 h, `walg_enabled: true`
- [ ] Janela de PITR ≤ 15 min — **hoje falha**: `pitr_enabled: false` (ver §0.1). O número
  “300/300 do preflight R26” é **simulação**, não medição de backup real; ver §6
- [ ] Crons críticos executaram nas últimas 24h
- [ ] DLQs abaixo de 500 itens (senão drenar antes de aceitar novo tráfego)
- [ ] `pg_net_health_snapshots` com snapshot ≤ 45 min de idade
- [ ] `db_health_snapshots` com snapshot ≤ 6 h de idade

## 6. Cenários testados (preflight R26) — **SIMULAÇÃO**

> O backup em si **já não depende desta seção**: a retenção real está medida no §0.1.

> ⚠️ **Nada nesta seção foi medido em produção.** Os números vêm de `scripts/gen-round26-preflight.ts`, que
> gera cenários sintéticos e não toca em backup, WAL ou cron de verdade. Servem para comparar políticas de
> retry/RPO no papel, **não** como prova de que o RPO de 15 min é cumprido. Prova de RPO/RTO é o teste de
> restauração real no §0; enquanto ele não for feito, trate este checklist como não verificado.

| Cenário | Amostras | Resultado |
|---|---|---|
| RPO com backup 5–15 min | 300 | 100% dentro do target |
| RTO drenagem + rehidratação | 300 | 100% ≤ 30 min |
| Ganho BRIN vs BTREE (1M–10M linhas) | 200 | 100% ratio ≥ 50× |

Relatório completo: `public/reports/round26-preflight.json`.

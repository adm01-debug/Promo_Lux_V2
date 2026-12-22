# Resgate de trabalho de agentes encontrado em bancos Docker orfaos

Estes arquivos **nao sao migrations** e **nao devem ser aplicados automaticamente**.
Cada `.sql` traz a definicao (DDL) de objetos que existiam em bancos de teste criados por agentes
(volumes Docker orfaos) e que **nao apareciam em nenhuma migration** deste repositorio nem de outro.

Foram preservados aqui para nao se perder nada antes da limpeza desses volumes. Muitos itens sao
sondas descartaveis (`dbg*`, `trg1`, `nova3`...). Outros podem ser trabalho real; revisar e, se for o
caso, transformar em migration propria.


| Arquivo (hash do esquema) | Bancos que o continham | Objetos |
|---|---|---|
| `9e7a70f208e9.sql` | 1 | POLICY:circuit_breaker_snapshots_svc, POLICY:changelog_entries_svc, POLICY:reaper_alert_history_svc, POLICY:sla_snapshots_svc, POLICY:scrape_worker_state_svc, POLICY:robots_cache_svc, POLICY:queue_sla_defaults_svc |

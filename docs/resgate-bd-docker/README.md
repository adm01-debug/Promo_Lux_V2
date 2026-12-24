# Resgate de trabalho de agentes encontrado em bancos Docker orfaos

Estes arquivos **nao sao migrations** e **nao devem ser aplicados automaticamente**.
Cada `.sql` traz a definicao (DDL) de objetos que existiam em bancos de teste criados por agentes
(volumes Docker orfaos) e que **nao apareciam em nenhuma migration** deste repositorio nem de outro.

Foram preservados aqui para nao se perder nada antes da limpeza desses volumes. Muitos itens sao
sondas descartaveis (`dbg*`, `trg1`, `nova3`...). Outros podem ser trabalho real; revisar e, se for o
caso, transformar em migration propria.

Backup completo (esquema + dados logicos de todos os bancos auditados): `D:\Backups\docker-db-dumps-20261221`.

| Arquivo (hash do esquema) | Bancos que o continham | Objetos |
|---|---|---|
| `b2f33feb8967.sql` | 1 | FUNCTION:seed_sem_lock |
| `b60d2e10edf9.sql` | 1 | FUNCTION:verificar_crons_parados_nova |
| `c799f719c87a.sql` | 1 | FUNCTION:prova_ro |
| `9e7a70f208e9.sql` | 1 | POLICY `*_svc` em 7 tabelas |

## Destino de cada resgate (revisado em 2026-12-24)

| Item | Veredito |
|---|---|
| `seed_sem_lock`, `verificar_crons_parados_nova`, `prova_ro` | Sondas de teste do agente. Nao promovidas. |
| `9e7a70f208e9` (7 policies de `service_role`) | **Promovidas** para a migration `20261224090000_policy_service_role_nas_3_tabelas_sem_cobertura.sql`. Em producao, 3 tabelas do lote ja tinham policy equivalente; faltavam `robots_cache`, `scrape_worker_state`, `sla_snapshots` e `queue_sla_defaults`. |

`service_role` tem `rolbypassrls = true` (medido em 2026-12-24), entao a ausencia dessas policies nunca
quebrou escrita. A promocao serve para alinhar ao padrao das outras ~40 tabelas e para nao haver quebra
silenciosa caso o bypass seja revogado.

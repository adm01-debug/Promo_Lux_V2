# Schemas

Schemas internos do Supabase ficam fora da introspecção geral (`_analytics, _realtime, _supavisor, auth, cron, extensions, graphql, graphql_public, net, pg_stat_statements, pgbouncer, pgmq, pgsodium, pgsodium_masks, pgtle, realtime, repack, storage, supabase_functions, supabase_migrations, vault`).

| schema | owner | USAGE para roles da API | comentário |
|---|---|---|---|
| _mcp_audit_test | postgres |  |  |
| _v3_audit | postgres |  |  |
| public | postgres | anon, authenticated, service_role | Schema da aplicacao. Visitante sem login (anon) nao tem privilegio de tabela nem de view aqui (A-016): o que e publico passa por RPC SECURITY DEFINER com EXECUTE para anon. |

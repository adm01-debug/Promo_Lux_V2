# Realtime

## Publications

| publication | all tables | insert | update | delete | truncate |
|---|---|---|---|---|---|
| supabase_realtime | não | sim | sim | sim | sim |
| supabase_realtime_messages_publication | não | sim | não | não | não |

## Tabelas publicadas (Postgres Changes)

| publication | tabela | replica identity |
|---|---|---|
| supabase_realtime | public.automation_execution_logs | full |
| supabase_realtime | public.automation_steps | default |
| supabase_realtime | public.companies | full |
| supabase_realtime | public.deals | default |
| supabase_realtime | public.lusha_dm_search_history | default |
| supabase_realtime | public.notifications | default |
| supabase_realtime | public.scrape_dead_letter | full |
| supabase_realtime | public.scrape_jobs | full |
| supabase_realtime | public.scrape_queue | full |
| supabase_realtime | public.scrape_results | default |
| supabase_realtime | public.workflows | default |
| supabase_realtime_messages_publication | realtime.messages |  |

## Broadcast / Presence (policies em realtime.messages)

_nenhum_

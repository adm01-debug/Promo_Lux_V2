# public.apollo_search_cache

> Cache de busca por dominio no Apollo, com validade e contagem de acertos.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `cache_key` | `text` | não |  |  |  |
| 2 | `domain` | `text` | não |  |  |  |
| 3 | `status` | `text` | não |  |  |  |
| 4 | `payload` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 5 | `contact_count` | `integer` | não | `0` |  |  |
| 6 | `hit_count` | `integer` | não | `0` |  |  |
| 7 | `fetched_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `expires_at` | `timestamp with time zone` | não |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| apollo_search_cache_pkey | PRIMARY KEY | `PRIMARY KEY (cache_key)` |  |  | sim |
| apollo_search_cache_status_check | CHECK | `CHECK (status = ANY (ARRAY['hit'::text, 'empty'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| apollo_search_cache_domain_idx | btree | domain | não | sim |  | `CREATE INDEX apollo_search_cache_domain_idx ON public.apollo_search_cache USING btree (domain)` |
| apollo_search_cache_expires_idx | btree | expires_at | não | sim |  | `CREATE INDEX apollo_search_cache_expires_idx ON public.apollo_search_cache USING btree (expires_at)` |
| apollo_search_cache_pkey | btree | cache_key | sim | sim |  | `CREATE UNIQUE INDEX apollo_search_cache_pkey ON public.apollo_search_cache USING btree (cache_key)` |


## Policies (RLS)

### `apollo_cache_service_all`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

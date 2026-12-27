# public.cnpj_enrich_cache

> Cache da consulta por CNPJ por provedor, com validade e contagem de acertos, para nao pagar duas vezes pelo mesmo dado.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `cnpj` | `text` | não |  |  |  |
| 2 | `source` | `text` | não |  |  |  |
| 3 | `status` | `text` | não |  |  |  |
| 4 | `payload` | `jsonb` | sim |  |  |  |
| 5 | `fetched_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `expires_at` | `timestamp with time zone` | não |  |  |  |
| 7 | `hit_count` | `integer` | não | `0` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cnpj_enrich_cache_cnpj_check | CHECK | `CHECK (cnpj ~ '^[0-9]{14}$'::text)` |  |  | sim |
| cnpj_enrich_cache_pkey | PRIMARY KEY | `PRIMARY KEY (cnpj)` |  |  | sim |
| cnpj_enrich_cache_status_check | CHECK | `CHECK (status = ANY (ARRAY['success'::text, 'not_found'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cnpj_enrich_cache_expires_idx | btree | expires_at | não | sim |  | `CREATE INDEX cnpj_enrich_cache_expires_idx ON public.cnpj_enrich_cache USING btree (expires_at)` |
| cnpj_enrich_cache_pkey | btree | cnpj | sim | sim |  | `CREATE UNIQUE INDEX cnpj_enrich_cache_pkey ON public.cnpj_enrich_cache USING btree (cnpj)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

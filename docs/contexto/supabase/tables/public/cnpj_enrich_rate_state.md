# public.cnpj_enrich_rate_state

> Controle de ritmo das chamadas de CNPJ por provedor (janela e quantidade no periodo).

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
| 1 | `source` | `text` | não |  |  |  |
| 2 | `window_start` | `timestamp with time zone` | não | `date_trunc('minute'::text, now())` |  |  |
| 3 | `request_count` | `integer` | não | `0` |  |  |
| 4 | `limit_per_minute` | `integer` | não | `5` |  |  |
| 5 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cnpj_enrich_rate_state_pkey | PRIMARY KEY | `PRIMARY KEY (source)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cnpj_enrich_rate_state_pkey | btree | source | sim | sim |  | `CREATE UNIQUE INDEX cnpj_enrich_rate_state_pkey ON public.cnpj_enrich_rate_state USING btree (source)` |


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

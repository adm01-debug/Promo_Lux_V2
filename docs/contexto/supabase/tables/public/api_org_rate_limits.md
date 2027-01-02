# public.api_org_rate_limits

> Contagem de chamadas por organizacao dentro da janela de tempo, somando todas as chaves.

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `window_start` | `timestamp with time zone` | não | `date_trunc('hour'::text, now())` |  |  |
| 4 | `count` | `integer` | não | `0` |  |  |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| api_org_rate_limits_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| api_org_rate_limits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| api_org_rate_limits_window_key | UNIQUE | `UNIQUE (organization_id, window_start)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| api_org_rate_limits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX api_org_rate_limits_pkey ON public.api_org_rate_limits USING btree (id)` |
| api_org_rate_limits_window_key | btree | organization_id, window_start | sim | sim |  | `CREATE UNIQUE INDEX api_org_rate_limits_window_key ON public.api_org_rate_limits USING btree (organization_id, window_start)` |


## Policies (RLS)

### `service_role_full_api_org_rate_limits`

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
| trg_api_org_rate_limits_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

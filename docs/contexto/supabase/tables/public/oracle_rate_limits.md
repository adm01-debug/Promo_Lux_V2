# public.oracle_rate_limits

> Teto de uso do Oraculo por organizacao e por acao, contado em janelas de tempo.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `window_start` | `timestamp with time zone` | não | `date_trunc('hour'::text, now())` |  |  |
| 4 | `action` | `text` | não | `'search_decisors'::text` |  |  |
| 5 | `count` | `integer` | não | `0` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| oracle_rate_limits_organization_id_action_window_start_key | UNIQUE | `UNIQUE (organization_id, action, window_start)` |  |  | sim |
| oracle_rate_limits_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| oracle_rate_limits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_oracle_rate_limits_window | btree | organization_id, window_start | não | sim |  | `CREATE INDEX idx_oracle_rate_limits_window ON public.oracle_rate_limits USING btree (organization_id, window_start DESC)` |
| oracle_rate_limits_organization_id_action_window_start_key | btree | organization_id, action, window_start | sim | sim |  | `CREATE UNIQUE INDEX oracle_rate_limits_organization_id_action_window_start_key ON public.oracle_rate_limits USING btree (organization_id, action, window_start)` |
| oracle_rate_limits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX oracle_rate_limits_pkey ON public.oracle_rate_limits USING btree (id)` |


## Policies (RLS)

### `org_members_view_rate_limits`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `service_role_full_rate_limits`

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
| trg_oracle_rate_limits_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

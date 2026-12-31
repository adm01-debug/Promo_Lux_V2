# public.partition_policies

> Regra que diz a partir de quantas linhas ou bytes uma tabela deveria ser particionada.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `table_name` | `text` | não |  |  |  |
| 3 | `threshold_rows` | `bigint` | não | `10000000` |  |  |
| 4 | `threshold_bytes` | `bigint` | não | `'5368709120'::bigint` |  |  |
| 5 | `partition_by` | `text` | não | `'RANGE (created_at) — mensal'::text` |  |  |
| 6 | `cooldown_hours` | `integer` | não | `168` |  |  |
| 7 | `enabled` | `boolean` | não | `true` |  |  |
| 8 | `notes` | `text` | sim |  |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| partition_policies_cooldown_chk | CHECK | `CHECK (cooldown_hours >= 1)` |  |  | sim |
| partition_policies_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| partition_policies_table_name_key | UNIQUE | `UNIQUE (table_name)` |  |  | sim |
| partition_policies_threshold_bytes_chk | CHECK | `CHECK (threshold_bytes > 0)` |  |  | sim |
| partition_policies_threshold_rows_chk | CHECK | `CHECK (threshold_rows > 0)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.partition_advisories | partition_advisories_policy_id_fkey | policy_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| partition_policies_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX partition_policies_pkey ON public.partition_policies USING btree (id)` |
| partition_policies_table_name_key | btree | table_name | sim | sim |  | `CREATE UNIQUE INDEX partition_policies_table_name_key ON public.partition_policies USING btree (table_name)` |


## Policies (RLS)

### `Admins gerenciam políticas de partição`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `mfa_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |

### `mfa_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |

### `mfa_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_partition_policies | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_partition_policies_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

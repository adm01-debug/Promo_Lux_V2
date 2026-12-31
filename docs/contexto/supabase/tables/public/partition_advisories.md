# public.partition_advisories

> Aviso gerado quando uma tabela passou do limite da regra de particionamento, com a recomendacao e o aceite.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `policy_id` | `uuid` | sim |  |  |  |
| 3 | `table_name` | `text` | não |  |  |  |
| 4 | `live_rows` | `bigint` | não |  |  |  |
| 5 | `total_bytes` | `bigint` | não |  |  |  |
| 6 | `threshold_rows` | `bigint` | não |  |  |  |
| 7 | `threshold_bytes` | `bigint` | não |  |  |  |
| 8 | `breached_rows` | `boolean` | não | `false` |  |  |
| 9 | `breached_bytes` | `boolean` | não | `false` |  |  |
| 10 | `recommendation` | `text` | não |  |  |  |
| 11 | `acknowledged_by` | `uuid` | sim |  |  |  |
| 12 | `acknowledged_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| partition_advisories_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| partition_advisories_policy_id_fkey | FOREIGN KEY | `FOREIGN KEY (policy_id) REFERENCES partition_policies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_partition_advisories_policy_id | btree | policy_id | não | sim |  | `CREATE INDEX idx_partition_advisories_policy_id ON public.partition_advisories USING btree (policy_id)` |
| idx_partition_advisories_table_created | btree | table_name, created_at | não | sim |  | `CREATE INDEX idx_partition_advisories_table_created ON public.partition_advisories USING btree (table_name, created_at DESC)` |
| idx_partition_advisories_unacked | btree | table_name | não | sim | `(acknowledged_at IS NULL)` | `CREATE INDEX idx_partition_advisories_unacked ON public.partition_advisories USING btree (table_name) WHERE (acknowledged_at IS NULL)` |
| partition_advisories_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX partition_advisories_pkey ON public.partition_advisories USING btree (id)` |


## Policies (RLS)

### `Admins reconhecem recomendações de partição`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `Admins veem recomendações de partição`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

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

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

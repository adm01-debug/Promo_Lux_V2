# public.bulk_imports

> Cada importacao de planilha: arquivo, quantas linhas entraram, quantas foram puladas e os erros por linha.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 4 | `entity` | `text` | não | `'companies'::text` |  |  |
| 5 | `file_name` | `text` | sim |  |  |  |
| 6 | `total_rows` | `integer` | não | `0` |  |  |
| 7 | `inserted_count` | `integer` | não | `0` |  |  |
| 8 | `skipped_count` | `integer` | não | `0` |  |  |
| 9 | `invalid_count` | `integer` | não | `0` |  |  |
| 10 | `errors` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| bulk_imports_entity_check | CHECK | `CHECK (entity = ANY (ARRAY['companies'::text, 'stakeholders'::text, 'deals'::text]))` |  |  | sim |
| bulk_imports_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| bulk_imports_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| bulk_imports_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX bulk_imports_pkey ON public.bulk_imports USING btree (id)` |
| idx_bulk_imports_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_bulk_imports_org ON public.bulk_imports USING btree (organization_id, created_at DESC)` |
| idx_bulk_imports_user | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_bulk_imports_user ON public.bulk_imports USING btree (user_id, created_at DESC)` |


## Policies (RLS)

### `Service manage bulk_imports`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users insert own bulk_imports`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(user_id = auth.uid())` |

### `Users view own bulk_imports`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_bulk_imports | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

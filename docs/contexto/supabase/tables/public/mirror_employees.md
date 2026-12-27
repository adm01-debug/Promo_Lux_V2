# public.mirror_employees

> Copia somente-leitura de Departamento_Pessoal_V3.public.colaboradores. Sem CPF e sem salario: dado pessoal sensivel nao sai da origem.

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
| 2 | `origin_key` | `text` | não | `'dp'::text` |  |  |
| 3 | `external_id` | `uuid` | não |  |  |  |
| 4 | `full_name` | `text` | não |  |  |  |
| 5 | `email` | `text` | sim |  |  |  |
| 6 | `cargo` | `text` | sim |  |  |  |
| 7 | `cargo_id` | `uuid` | sim |  |  |  |
| 8 | `departamento` | `text` | sim |  |  |  |
| 9 | `status` | `text` | sim |  |  |  |
| 10 | `data_admissao` | `date` | sim |  |  |  |
| 11 | `raw_data` | `jsonb` | sim |  |  |  |
| 12 | `origin_updated_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `synced_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `removed_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 16 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| mirror_employees_origin_key_external_id_key | UNIQUE | `UNIQUE (origin_key, external_id)` |  |  | sim |
| mirror_employees_origin_key_fkey | FOREIGN KEY | `FOREIGN KEY (origin_key) REFERENCES mirror_origins(key)` | NO ACTION | NO ACTION | sim |
| mirror_employees_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_mirror_employees_status | btree | status | não | sim |  | `CREATE INDEX idx_mirror_employees_status ON public.mirror_employees USING btree (status)` |
| mirror_employees_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  | `CREATE UNIQUE INDEX mirror_employees_origin_key_external_id_key ON public.mirror_employees USING btree (origin_key, external_id)` |
| mirror_employees_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX mirror_employees_pkey ON public.mirror_employees USING btree (id)` |


## Policies (RLS)

### `mirror_employees_read`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_mirror_employees | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_mirror_employees_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_mirror_set_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

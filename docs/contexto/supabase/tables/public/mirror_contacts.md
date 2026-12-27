# public.mirror_contacts

> Copia somente-leitura de Singu_V2.public.contacts (so os ligados a fornecedor ou transportadora).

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
| 2 | `origin_key` | `text` | não | `'singu'::text` |  |  |
| 3 | `external_id` | `uuid` | não |  |  |  |
| 4 | `company_id` | `uuid` | não |  |  |  |
| 5 | `full_name` | `text` | não |  |  |  |
| 6 | `email` | `text` | sim |  |  |  |
| 7 | `phone` | `text` | sim |  |  |  |
| 8 | `cargo` | `text` | sim |  |  |  |
| 9 | `departamento` | `text` | sim |  |  |  |
| 10 | `entity_kind` | `text` | sim |  |  |  |
| 11 | `source` | `text` | sim |  |  |  |
| 12 | `raw_data` | `jsonb` | sim |  |  |  |
| 13 | `origin_updated_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `synced_at` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `removed_at` | `timestamp with time zone` | sim |  |  |  |
| 16 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| mirror_contacts_entity_kind_check | CHECK | `CHECK (entity_kind = ANY (ARRAY['fornecedor'::text, 'transportadora'::text]))` |  |  | sim |
| mirror_contacts_origin_key_external_id_key | UNIQUE | `UNIQUE (origin_key, external_id)` |  |  | sim |
| mirror_contacts_origin_key_fkey | FOREIGN KEY | `FOREIGN KEY (origin_key) REFERENCES mirror_origins(key)` | NO ACTION | NO ACTION | sim |
| mirror_contacts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_mirror_contacts_company | btree | origin_key, company_id | não | sim |  | `CREATE INDEX idx_mirror_contacts_company ON public.mirror_contacts USING btree (origin_key, company_id)` |
| mirror_contacts_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  | `CREATE UNIQUE INDEX mirror_contacts_origin_key_external_id_key ON public.mirror_contacts USING btree (origin_key, external_id)` |
| mirror_contacts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX mirror_contacts_pkey ON public.mirror_contacts USING btree (id)` |


## Policies (RLS)

### `mirror_contacts_read`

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
| trg_audit_mirror_contacts | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_mirror_contacts_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_mirror_set_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

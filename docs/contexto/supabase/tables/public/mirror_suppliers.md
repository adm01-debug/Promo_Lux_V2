# public.mirror_suppliers

> Copia somente-leitura de Singu_V2.public.suppliers + companies. A edicao continua no Singu.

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
| 5 | `name` | `text` | não |  |  |  |
| 6 | `trade_name` | `text` | sim |  |  |  |
| 7 | `cnpj` | `text` | sim |  |  |  |
| 8 | `email` | `text` | sim |  |  |  |
| 9 | `phone` | `text` | sim |  |  |  |
| 10 | `website` | `text` | sim |  |  |  |
| 11 | `sector` | `text` | sim |  |  |  |
| 12 | `categoria` | `text` | sim |  |  |  |
| 13 | `tipo_fornecedor` | `text` | sim |  |  |  |
| 14 | `homologado` | `boolean` | não | `false` |  |  |
| 15 | `data_homologacao` | `date` | sim |  |  |  |
| 16 | `score_geral` | `numeric` | sim |  |  |  |
| 17 | `prazo_entrega_medio` | `text` | sim |  |  |  |
| 18 | `pedido_minimo` | `text` | sim |  |  |  |
| 19 | `forma_pagamento` | `text` | sim |  |  |  |
| 20 | `prazo_pagamento` | `text` | sim |  |  |  |
| 21 | `tem_integracao` | `boolean` | não | `false` |  |  |
| 22 | `raw_data` | `jsonb` | sim |  |  |  |
| 23 | `origin_updated_at` | `timestamp with time zone` | sim |  |  |  |
| 24 | `synced_at` | `timestamp with time zone` | não | `now()` |  |  |
| 25 | `removed_at` | `timestamp with time zone` | sim |  |  |  |
| 26 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 27 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| mirror_suppliers_cnpj_check | CHECK | `CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$'::text)` |  |  | sim |
| mirror_suppliers_origin_key_external_id_key | UNIQUE | `UNIQUE (origin_key, external_id)` |  |  | sim |
| mirror_suppliers_origin_key_fkey | FOREIGN KEY | `FOREIGN KEY (origin_key) REFERENCES mirror_origins(key)` | NO ACTION | NO ACTION | sim |
| mirror_suppliers_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_mirror_suppliers_cnpj | btree | cnpj | não | sim | `(cnpj IS NOT NULL)` | `CREATE INDEX idx_mirror_suppliers_cnpj ON public.mirror_suppliers USING btree (cnpj) WHERE (cnpj IS NOT NULL)` |
| idx_mirror_suppliers_nome | btree |  | não | sim |  | `CREATE INDEX idx_mirror_suppliers_nome ON public.mirror_suppliers USING btree (lower(name))` |
| mirror_suppliers_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  | `CREATE UNIQUE INDEX mirror_suppliers_origin_key_external_id_key ON public.mirror_suppliers USING btree (origin_key, external_id)` |
| mirror_suppliers_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX mirror_suppliers_pkey ON public.mirror_suppliers USING btree (id)` |


## Policies (RLS)

### `mirror_suppliers_read`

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
| trg_audit_mirror_suppliers | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_mirror_suppliers_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_mirror_set_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

# public.mirror_carriers

> Copia somente-leitura de Singu_V2.public.carriers + companies. A edicao continua no Singu.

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
| 12 | `tipo_transporte` | `text` | sim |  |  |  |
| 13 | `estados_atendidos` | `text` | sim |  |  |  |
| 14 | `cidades_atendidas` | `text` | sim |  |  |  |
| 15 | `prazo_por_trecho` | `text` | sim |  |  |  |
| 16 | `tipo_frete` | `text` | sim |  |  |  |
| 17 | `transportadora_validada` | `boolean` | não | `false` |  |  |
| 18 | `data_validacao` | `date` | sim |  |  |  |
| 19 | `homologado` | `boolean` | não | `false` |  |  |
| 20 | `score_geral` | `numeric` | sim |  |  |  |
| 21 | `observacoes` | `text` | sim |  |  |  |
| 22 | `raw_data` | `jsonb` | sim |  |  |  |
| 23 | `origin_updated_at` | `timestamp with time zone` | sim |  |  |  |
| 24 | `synced_at` | `timestamp with time zone` | não | `now()` |  |  |
| 25 | `removed_at` | `timestamp with time zone` | sim |  |  |  |
| 26 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 27 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| mirror_carriers_cnpj_check | CHECK | `CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$'::text)` |  |  | sim |
| mirror_carriers_origin_key_external_id_key | UNIQUE | `UNIQUE (origin_key, external_id)` |  |  | sim |
| mirror_carriers_origin_key_fkey | FOREIGN KEY | `FOREIGN KEY (origin_key) REFERENCES mirror_origins(key)` | NO ACTION | NO ACTION | sim |
| mirror_carriers_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_mirror_carriers_cnpj | btree | cnpj | não | sim | `(cnpj IS NOT NULL)` | `CREATE INDEX idx_mirror_carriers_cnpj ON public.mirror_carriers USING btree (cnpj) WHERE (cnpj IS NOT NULL)` |
| mirror_carriers_origin_key_external_id_key | btree | origin_key, external_id | sim | sim |  | `CREATE UNIQUE INDEX mirror_carriers_origin_key_external_id_key ON public.mirror_carriers USING btree (origin_key, external_id)` |
| mirror_carriers_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX mirror_carriers_pkey ON public.mirror_carriers USING btree (id)` |


## Policies (RLS)

### `mirror_carriers_read`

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
| trg_audit_mirror_carriers | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_mirror_carriers_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_mirror_set_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

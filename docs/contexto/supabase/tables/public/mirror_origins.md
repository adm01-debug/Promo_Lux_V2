# public.mirror_origins

> Origens espelhadas no LUX (Singu_V2, Departamento Pessoal V3) e o horario do ultimo sync. last_synced_at so avanca quando o sync termina inteiro: falha no meio nao rebaixa a copia valida.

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
| 1 | `key` | `text` | não |  |  |  |
| 2 | `label` | `text` | não |  |  |  |
| 3 | `project_ref` | `text` | não |  |  |  |
| 4 | `last_synced_at` | `timestamp with time zone` | sim |  |  |  |
| 5 | `last_status` | `text` | sim |  |  |  |
| 6 | `last_message` | `text` | sim |  |  |  |
| 7 | `last_rows` | `integer` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| mirror_origins_last_status_check | CHECK | `CHECK (last_status = ANY (ARRAY['ok'::text, 'parcial'::text, 'falha'::text]))` |  |  | sim |
| mirror_origins_pkey | PRIMARY KEY | `PRIMARY KEY (key)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.mirror_carriers | mirror_carriers_origin_key_fkey | origin_key | NO ACTION |
| public.mirror_contacts | mirror_contacts_origin_key_fkey | origin_key | NO ACTION |
| public.mirror_employees | mirror_employees_origin_key_fkey | origin_key | NO ACTION |
| public.mirror_suppliers | mirror_suppliers_origin_key_fkey | origin_key | NO ACTION |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| mirror_origins_pkey | btree | key | sim | sim |  | `CREATE UNIQUE INDEX mirror_origins_pkey ON public.mirror_origins USING btree (key)` |


## Policies (RLS)

### `mirror_origins_read`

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
| trg_mirror_origins_updated_at | BEFORE | UPDATE | ROW | enabled | public.tg_mirror_set_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

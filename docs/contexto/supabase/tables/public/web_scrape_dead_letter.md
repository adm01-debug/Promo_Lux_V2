# public.web_scrape_dead_letter

> Tarefa de leitura de pagina que falhou ate o limite, com motivo, para reprocessamento.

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
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `original_task_id` | `uuid` | sim |  |  |  |
| 5 | `url` | `text` | não |  |  |  |
| 6 | `payload` | `jsonb` | não |  |  |  |
| 7 | `attempts` | `integer` | não |  |  |  |
| 8 | `last_error` | `text` | sim |  |  |  |
| 9 | `failure_reason` | `text` | sim |  |  |  |
| 10 | `trace_id` | `uuid` | sim |  |  |  |
| 11 | `failed_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `replayed_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| web_scrape_dead_letter_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| web_scrape_dead_letter_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_web_scrape_dl_org | btree | organization_id, failed_at | não | sim |  | `CREATE INDEX idx_web_scrape_dl_org ON public.web_scrape_dead_letter USING btree (organization_id, failed_at DESC)` |
| idx_web_scrape_dl_pending | btree | failed_at | não | sim | `(replayed_at IS NULL)` | `CREATE INDEX idx_web_scrape_dl_pending ON public.web_scrape_dead_letter USING btree (failed_at) WHERE (replayed_at IS NULL)` |
| web_scrape_dead_letter_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX web_scrape_dead_letter_pkey ON public.web_scrape_dead_letter USING btree (id)` |


## Policies (RLS)

### `web_scrape_dl_org_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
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

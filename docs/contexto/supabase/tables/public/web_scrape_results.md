# public.web_scrape_results

> Conteudo extraido de uma pagina (titulo, descricao, markdown, links e JSON extraido) com o status HTTP da coleta.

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
| 4 | `queue_task_id` | `uuid` | sim |  |  |  |
| 5 | `trace_id` | `uuid` | sim |  |  |  |
| 6 | `url` | `text` | não |  |  |  |
| 7 | `final_url` | `text` | sim |  |  |  |
| 8 | `http_status` | `integer` | sim |  |  |  |
| 9 | `content_type` | `text` | sim |  |  |  |
| 10 | `title` | `text` | sim |  |  |  |
| 11 | `description` | `text` | sim |  |  |  |
| 12 | `markdown` | `text` | sim |  |  |  |
| 13 | `links` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 14 | `extracted_json` | `jsonb` | sim |  |  |  |
| 15 | `extract_schema_hash` | `text` | sim |  |  |  |
| 16 | `partial_content` | `boolean` | não | `false` |  |  |
| 17 | `bytes` | `integer` | sim |  |  |  |
| 18 | `duration_ms` | `integer` | sim |  |  |  |
| 19 | `fetched_at` | `timestamp with time zone` | não | `now()` |  |  |
| 20 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| web_scrape_results_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| web_scrape_results_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| web_scrape_results_queue_task_id_fkey | FOREIGN KEY | `FOREIGN KEY (queue_task_id) REFERENCES web_scrape_queue(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_web_scrape_results_org | btree | organization_id, fetched_at | não | sim |  | `CREATE INDEX idx_web_scrape_results_org ON public.web_scrape_results USING btree (organization_id, fetched_at DESC)` |
| idx_web_scrape_results_task | btree | queue_task_id | não | sim |  | `CREATE INDEX idx_web_scrape_results_task ON public.web_scrape_results USING btree (queue_task_id)` |
| idx_web_scrape_results_trace | btree | trace_id | não | sim |  | `CREATE INDEX idx_web_scrape_results_trace ON public.web_scrape_results USING btree (trace_id)` |
| web_scrape_results_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX web_scrape_results_pkey ON public.web_scrape_results USING btree (id)` |


## Policies (RLS)

### `web_scrape_results_org_select`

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

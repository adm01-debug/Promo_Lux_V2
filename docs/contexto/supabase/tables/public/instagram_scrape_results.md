# public.instagram_scrape_results

> Resultado de uma raspagem do Instagram: conteudo normalizado e payload bruto do provedor.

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
| 2 | `queue_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não |  |  |  |
| 4 | `target_type` | `text` | não |  |  |  |
| 5 | `target_value` | `text` | não |  |  |  |
| 6 | `item_type` | `text` | não |  |  |  |
| 7 | `normalized` | `jsonb` | não |  |  |  |
| 8 | `raw` | `jsonb` | sim |  |  |  |
| 9 | `fetched_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| instagram_scrape_results_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| instagram_scrape_results_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| instagram_scrape_results_queue_id_fkey | FOREIGN KEY | `FOREIGN KEY (queue_id) REFERENCES instagram_scrape_queue(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_ig_results_org_time | btree | organization_id, fetched_at | não | sim |  | `CREATE INDEX idx_ig_results_org_time ON public.instagram_scrape_results USING btree (organization_id, fetched_at DESC)` |
| idx_ig_results_queue | btree | queue_id | não | sim |  | `CREATE INDEX idx_ig_results_queue ON public.instagram_scrape_results USING btree (queue_id)` |
| instagram_scrape_results_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX instagram_scrape_results_pkey ON public.instagram_scrape_results USING btree (id)` |


## Policies (RLS)

### `org members read ig results`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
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

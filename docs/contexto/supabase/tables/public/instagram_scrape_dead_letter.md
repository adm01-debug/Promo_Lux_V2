# public.instagram_scrape_dead_letter

> Item da fila do Instagram que esgotou as tentativas, com a classe do erro, para reprocessamento.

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
| 6 | `params` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 7 | `attempts` | `integer` | não |  |  |  |
| 8 | `last_error` | `text` | sim |  |  |  |
| 9 | `error_class` | `text` | sim |  |  |  |
| 10 | `first_seen_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `last_seen_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| instagram_scrape_dead_letter_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| instagram_scrape_dead_letter_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_ig_dlq_org_time | btree | organization_id, last_seen_at | não | sim |  | `CREATE INDEX idx_ig_dlq_org_time ON public.instagram_scrape_dead_letter USING btree (organization_id, last_seen_at DESC)` |
| instagram_scrape_dead_letter_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX instagram_scrape_dead_letter_pkey ON public.instagram_scrape_dead_letter USING btree (id)` |


## Policies (RLS)

### `org members read ig dlq`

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

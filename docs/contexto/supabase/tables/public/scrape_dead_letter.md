# public.scrape_dead_letter

> Item de raspagem que falhou ate o limite de tentativas; fica aqui para reprocessamento manual.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | sim |
| replica identity | full |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `queue_id` | `uuid` | sim |  |  |  |
| 3 | `organization_id` | `uuid` | não |  |  |  |
| 4 | `user_id` | `uuid` | não |  |  |  |
| 5 | `scrape_job_id` | `uuid` | sim |  |  |  |
| 6 | `source` | `text` | não | `'gmaps'::text` |  |  |
| 7 | `payload` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 8 | `attempts` | `integer` | não | `0` |  |  |
| 9 | `last_error` | `text` | sim |  |  |  |
| 10 | `failed_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `replayed_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scrape_dead_letter_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| scrape_dead_letter_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_scrape_dlq_org | btree | organization_id, failed_at | não | sim |  | `CREATE INDEX idx_scrape_dlq_org ON public.scrape_dead_letter USING btree (organization_id, failed_at DESC)` |
| scrape_dead_letter_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scrape_dead_letter_pkey ON public.scrape_dead_letter USING btree (id)` |


## Policies (RLS)

### `Org members view dead letter`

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

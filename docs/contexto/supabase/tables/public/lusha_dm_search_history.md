# public.lusha_dm_search_history

> Historico de busca de decisores por dominio ou LinkedIn, com quantos foram encontrados e quanto demorou.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 4 | `domain` | `text` | não |  |  |  |
| 5 | `linkedin_url` | `text` | sim |  |  |  |
| 6 | `status` | `text` | não |  |  |  |
| 7 | `decision_makers_count` | `integer` | não | `0` |  |  |
| 8 | `error_message` | `text` | sim |  |  |  |
| 9 | `duration_ms` | `integer` | sim |  |  |  |
| 10 | `metadata` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lusha_dm_search_history_empresa_obrigatoria | CHECK | `CHECK (organization_id IS NOT NULL)` |  |  | sim |
| lusha_dm_search_history_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| lusha_dm_search_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| lusha_dm_search_history_status_check | CHECK | `CHECK (status = ANY (ARRAY['done'::text, 'failed'::text, 'cancelled'::text, 'processing'::text, 'queued'::text]))` |  |  | sim |
| lusha_dm_search_history_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_lusha_dm_hist_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_lusha_dm_hist_org_created ON public.lusha_dm_search_history USING btree (organization_id, created_at DESC)` |
| idx_lusha_dm_hist_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_lusha_dm_hist_user_created ON public.lusha_dm_search_history USING btree (user_id, created_at DESC)` |
| idx_lusha_dm_hist_user_domain | btree | user_id, domain | não | sim |  | `CREATE INDEX idx_lusha_dm_hist_user_domain ON public.lusha_dm_search_history USING btree (user_id, domain)` |
| idx_lusha_dm_hist_user_status | btree | user_id, status | não | sim |  | `CREATE INDEX idx_lusha_dm_hist_user_status ON public.lusha_dm_search_history USING btree (user_id, status)` |
| lusha_dm_search_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lusha_dm_search_history_pkey ON public.lusha_dm_search_history USING btree (id)` |


## Policies (RLS)

### `Users manage own dm history`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK | `(auth.uid() = user_id)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_lusha_dm_hist_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

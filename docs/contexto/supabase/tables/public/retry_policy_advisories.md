# public.retry_policy_advisories

> Sugestao de nova politica de retentativa calculada a partir do historico, com a taxa de sucesso esperada e a confianca.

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
| 2 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `current_policy` | `jsonb` | não |  |  |  |
| 4 | `candidate_policy` | `jsonb` | não |  |  |  |
| 5 | `observed_success_rate` | `numeric(5,4)` | não |  |  |  |
| 6 | `candidate_success_rate` | `numeric(5,4)` | não |  |  |  |
| 7 | `candidate_dlq_rate` | `numeric(5,4)` | não |  |  |  |
| 8 | `improvement_pp` | `numeric(6,4)` | não |  |  |  |
| 9 | `confidence` | `numeric(5,4)` | não |  |  |  |
| 10 | `sample_size` | `integer` | não |  |  |  |
| 11 | `applied_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `applied_by` | `uuid` | sim |  |  |  |
| 13 | `dismissed_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `notes` | `text` | sim |  |  |  |
| 15 | `organization_id` | `uuid` | sim |  |  | Opcional (E022): sem empresa = sugestao global, vista so por admin da plataforma. |
| 16 | `previous_policy` | `jsonb` | sim |  |  |  |
| 17 | `rolled_back_at` | `timestamp with time zone` | sim |  |  |  |
| 18 | `rolled_back_by` | `uuid` | sim |  |  |  |
| 19 | `applied_scope` | `text` | sim |  |  |  |
| 20 | `queue_kind` | `text` | não | `'scrape'::text` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| retry_policy_advisories_applied_by_fkey | FOREIGN KEY | `FOREIGN KEY (applied_by) REFERENCES auth.users(id)` | NO ACTION | NO ACTION | sim |
| retry_policy_advisories_applied_scope_check | CHECK | `CHECK (applied_scope = ANY (ARRAY['org'::text, 'global'::text]))` |  |  | sim |
| retry_policy_advisories_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| retry_policy_advisories_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| retry_policy_advisories_queue_kind_check | CHECK | `CHECK (queue_kind = ANY (ARRAY['scrape'::text, 'web'::text, 'instagram'::text]))` |  |  | sim |
| retry_policy_advisories_rolled_back_by_fkey | FOREIGN KEY | `FOREIGN KEY (rolled_back_by) REFERENCES auth.users(id)` | NO ACTION | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.org_retry_policies | org_retry_policies_source_advisory_id_fkey | source_advisory_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_retry_advisories_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_retry_advisories_org ON public.retry_policy_advisories USING btree (organization_id, created_at DESC)` |
| idx_retry_policy_advisories_applied_by | btree | applied_by | não | sim |  | `CREATE INDEX idx_retry_policy_advisories_applied_by ON public.retry_policy_advisories USING btree (applied_by)` |
| idx_retry_policy_advisories_pending | btree | created_at | não | sim | `((applied_at IS NULL) AND (dismissed_at IS NULL))` | `CREATE INDEX idx_retry_policy_advisories_pending ON public.retry_policy_advisories USING btree (created_at DESC) WHERE ((applied_at IS NULL) AND (dismissed_at IS NULL))` |
| idx_retry_policy_advisories_rolled_back_by | btree | rolled_back_by | não | sim |  | `CREATE INDEX idx_retry_policy_advisories_rolled_back_by ON public.retry_policy_advisories USING btree (rolled_back_by)` |
| retry_policy_advisories_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX retry_policy_advisories_pkey ON public.retry_policy_advisories USING btree (id)` |


## Policies (RLS)

### `Advisories select scoped`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(((organization_id IS NULL) AND has_role(auth.uid(), 'admin'::app_role)) OR ((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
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

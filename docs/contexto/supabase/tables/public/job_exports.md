# public.job_exports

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
| 2 | `job_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `organization_id` | `uuid` | sim |  |  |  |
| 5 | `format` | `text` | não |  |  |  |
| 6 | `status` | `text` | sim | `'pending'::text` |  |  |
| 7 | `file_url` | `text` | sim |  |  | Caminho do CSV no bucket privado job-exports. NULL quando o arquivo nunca foi gravado ou ja foi expurgado pela retencao (status = expired). |
| 8 | `created_at` | `timestamp with time zone` | sim | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| job_exports_job_id_fkey | FOREIGN KEY | `FOREIGN KEY (job_id) REFERENCES scrape_jobs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| job_exports_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| job_exports_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| job_exports_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'ready'::text, 'completed'::text, 'expired'::text, 'failed'::text]))` |  |  | sim |
| job_exports_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_job_exports_expiravel | btree | created_at | não | sim | `(file_url IS NOT NULL)` | `CREATE INDEX idx_job_exports_expiravel ON public.job_exports USING btree (created_at) WHERE (file_url IS NOT NULL)` |
| idx_job_exports_job | btree | job_id | não | sim |  | `CREATE INDEX idx_job_exports_job ON public.job_exports USING btree (job_id)` |
| idx_job_exports_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_job_exports_org ON public.job_exports USING btree (organization_id)` |
| idx_job_exports_user | btree | user_id | não | sim |  | `CREATE INDEX idx_job_exports_user ON public.job_exports USING btree (user_id)` |
| job_exports_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX job_exports_pkey ON public.job_exports USING btree (id)` |


## Policies (RLS)

### `Users can manage their own exports`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | SELECT |
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

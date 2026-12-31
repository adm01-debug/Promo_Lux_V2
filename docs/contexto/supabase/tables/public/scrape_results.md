# public.scrape_results

> Resultado bruto de uma raspagem, ligado a tarefa e a empresa criada, com a marca de ja processado.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `job_id` | `uuid` | não |  |  |  |
| 3 | `company_id` | `uuid` | sim |  |  |  |
| 4 | `raw_data` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 5 | `processed` | `boolean` | sim | `false` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 8 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scrape_results_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| scrape_results_job_id_fkey | FOREIGN KEY | `FOREIGN KEY (job_id) REFERENCES scrape_jobs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| scrape_results_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| scrape_results_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| scrape_results_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_scrape_results_company_id | btree | company_id | não | sim |  | `CREATE INDEX idx_scrape_results_company_id ON public.scrape_results USING btree (company_id)` |
| idx_scrape_results_job | btree | job_id | não | sim |  | `CREATE INDEX idx_scrape_results_job ON public.scrape_results USING btree (job_id)` |
| idx_scrape_results_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_scrape_results_org ON public.scrape_results USING btree (organization_id)` |
| idx_scrape_results_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_scrape_results_org_created ON public.scrape_results USING btree (organization_id, created_at DESC)` |
| idx_scrape_results_processed | btree | processed | não | sim |  | `CREATE INDEX idx_scrape_results_processed ON public.scrape_results USING btree (processed)` |
| idx_scrape_results_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_scrape_results_user_id ON public.scrape_results USING btree (user_id)` |
| scrape_results_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scrape_results_pkey ON public.scrape_results USING btree (id)` |


## Policies (RLS)

### `Admins delete scrape_results`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members insert scrape_results`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, ( SELECT auth.uid() AS uid))` |

### `Members view scrape_results`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, ( SELECT auth.uid() AS uid))` |
| WITH CHECK |  |

### `SDR+ update scrape_results`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'sdr'::app_role)` |

### `Service can manage scrape_results`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users can delete own scrape_results`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = ( SELECT auth.uid() AS uid))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_prevent_user_id_change_scrape_results | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

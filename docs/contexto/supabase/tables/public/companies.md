# public.companies

> Empresa prospectada: cadastro, contato, dados de enriquecimento, nota IPC e ciclo de vida. E o registro central da prospeccao.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | sim |
| replica identity | full |
| vem de extensão | não |
| usada por views | public.org_leaderboard, public.sales_goal_progress |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `name` | `text` | não |  |  |  |
| 3 | `sector` | `text` | sim |  |  |  |
| 4 | `location` | `text` | sim |  |  |  |
| 5 | `website` | `text` | sim |  |  |  |
| 6 | `phone` | `text` | sim |  |  |  |
| 7 | `email` | `text` | sim |  |  |  |
| 8 | `employees` | `text` | sim |  |  |  |
| 9 | `revenue` | `numeric` | sim |  |  |  |
| 10 | `source` | `text` | não | `'manual'::text` |  |  |
| 11 | `ipc_score` | `integer` | sim | `0` |  |  |
| 12 | `enriched` | `boolean` | sim | `false` |  |  |
| 13 | `starred` | `boolean` | sim | `false` |  |  |
| 14 | `raw_data` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 15 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 16 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `lat` | `double precision` | sim |  |  |  |
| 18 | `lng` | `double precision` | sim |  |  |  |
| 19 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 20 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 21 | `version` | `integer` | não | `1` |  |  |
| 22 | `cnpj` | `text` | sim |  |  |  |
| 23 | `linkedin_url` | `text` | sim |  |  |  |
| 24 | `instagram_url` | `text` | sim |  |  |  |
| 25 | `description` | `text` | sim |  |  |  |
| 26 | `logo_url` | `text` | sim |  |  |  |
| 27 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |
| 28 | `latitude` | `double precision` | sim |  |  |  |
| 29 | `longitude` | `double precision` | sim |  |  |  |
| 30 | `place_id` | `text` | sim |  |  |  |
| 31 | `cid` | `text` | sim |  |  |  |
| 32 | `plus_code` | `text` | sim |  |  |  |
| 33 | `google_maps_url` | `text` | sim |  |  |  |
| 34 | `street_view_url` | `text` | sim |  |  |  |
| 35 | `rating` | `numeric(3,2)` | sim |  |  |  |
| 36 | `review_count` | `integer` | sim |  |  |  |
| 37 | `price_range` | `text` | sim |  |  |  |
| 38 | `business_status` | `text` | sim |  |  |  |
| 39 | `thumbnail_url` | `text` | sim |  |  |  |
| 40 | `images` | `text[]` | sim |  |  |  |
| 41 | `open_hours` | `jsonb` | sim |  |  |  |
| 42 | `popular_times` | `jsonb` | sim |  |  |  |
| 43 | `timezone` | `text` | sim |  |  |  |
| 44 | `descriptions` | `text` | sim |  |  |  |
| 45 | `owner_claimed` | `boolean` | sim |  |  |  |
| 46 | `reservations_url` | `text` | sim |  |  |  |
| 47 | `order_online_url` | `text` | sim |  |  |  |
| 48 | `menu_url` | `text` | sim |  |  |  |
| 49 | `lifecycle_stage` | `text` | sim |  |  | Estagio de ciclo de vida derivado (lead/mql/sql/oportunidade/cliente/churn). Mantido por recalcular_ciclo_de_vida_empresa(). |
| 50 | `lifecycle_changed_at` | `timestamp with time zone` | sim |  |  | Ultima vez que o estagio mudou de valor. |
| 51 | `cnae_code` | `text` | sim |  |  | CNAE principal (codigo) vindo do cnpj-enrich |
| 52 | `cnae_text` | `text` | sim |  |  |  |
| 53 | `funding_stage` | `text` | sim |  |  | Estagio da ultima rodada (bootstrap, seed, series_a, ...) |
| 54 | `funding_total_usd` | `numeric` | sim |  |  | Total captado em rodadas, em dolar |
| 55 | `last_funding_at` | `date` | sim |  |  |  |
| 56 | `headcount` | `integer` | sim |  |  | Numero de funcionarios (numerico, complementa employees textual) |
| 57 | `headcount_growth_pct` | `numeric` | sim |  |  | Crescimento de headcount (%), tipicamente 6 ou 12 meses |
| 58 | `parent_company` | `text` | sim |  |  | Empresa-mae ou grupo economico |
| 59 | `visibility` | `text` | não | `'org'::text` |  | private = só o dono; team = membros de um time do dono; org = toda a organização (default). |
| 60 | `last_news_collect_at` | `timestamp with time zone` | sim |  |  | Última coleta automática de sinais de notícia (edge news-signals-collect). Usada como fila: a coleta pega as empresas com data mais antiga. |
| 61 | `hubspot_id` | `text` | sim |  |  | Id da empresa no HubSpot; chave do pull bidirecional (hubspot-sync). |
| 62 | `salesforce_id` | `text` | sim |  |  | Id da conta no Salesforce; evita recasar empresa homonima no push (salesforce-sync). |
| 63 | `pipedrive_id` | `text` | sim |  |  | Id da organizacao no Pipedrive; evita recasar empresa homonima no push (pipedrive-sync). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| companies_cnpj_formato | CHECK | `CHECK (cnpj IS NULL OR cnpj ~ '^[0-9]{14}$'::text)` |  |  | sim |
| companies_lifecycle_stage_check | CHECK | `CHECK (lifecycle_stage = ANY (ARRAY['lead'::text, 'mql'::text, 'sql'::text, 'oportunidade'::text, 'cliente'::text, 'churn'::text]))` |  |  | sim |
| companies_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| companies_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| companies_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| companies_visibility_check | CHECK | `CHECK (visibility = ANY (ARRAY['private'::text, 'team'::text, 'org'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_meetings | campaign_meetings_company_id_fkey | company_id | CASCADE |
| public.campaign_recipients | campaign_recipients_company_id_fkey | company_id | SET NULL |
| public.company_lifecycle_history | company_lifecycle_history_company_id_fkey | company_id | CASCADE |
| public.company_reviews | company_reviews_company_id_fkey | company_id | CASCADE |
| public.company_score_history | company_score_history_company_id_fkey | company_id | CASCADE |
| public.consent_records | consent_records_company_id_fkey | company_id | SET NULL |
| public.deals | deals_company_id_fkey | company_id | SET NULL |
| public.intent_signals | intent_signals_company_id_fkey | company_id | CASCADE |
| public.lusha_contacts | lusha_contacts_company_id_fkey | company_id | SET NULL |
| public.lusha_search_sessions | lusha_search_sessions_company_id_fkey | company_id | SET NULL |
| public.satisfaction_responses | satisfaction_responses_company_id_fkey | company_id | SET NULL |
| public.scrape_results | scrape_results_company_id_fkey | company_id | SET NULL |
| public.stakeholders | stakeholders_company_id_fkey | company_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| companies_latlon_idx | btree | latitude, longitude | não | sim | `((latitude IS NOT NULL) AND (longitude IS NOT NULL))` | `CREATE INDEX companies_latlon_idx ON public.companies USING btree (latitude, longitude) WHERE ((latitude IS NOT NULL) AND (longitude IS NOT NULL))` |
| companies_org_hubspot_id_idx | btree | organization_id, hubspot_id | não | sim | `(hubspot_id IS NOT NULL)` | `CREATE INDEX companies_org_hubspot_id_idx ON public.companies USING btree (organization_id, hubspot_id) WHERE (hubspot_id IS NOT NULL)` |
| companies_org_pipedrive_id_idx | btree | organization_id, pipedrive_id | não | sim | `(pipedrive_id IS NOT NULL)` | `CREATE INDEX companies_org_pipedrive_id_idx ON public.companies USING btree (organization_id, pipedrive_id) WHERE (pipedrive_id IS NOT NULL)` |
| companies_org_place_id_uk | btree | organization_id, place_id | sim | sim |  | `CREATE UNIQUE INDEX companies_org_place_id_uk ON public.companies USING btree (organization_id, place_id)` |
| companies_org_salesforce_id_idx | btree | organization_id, salesforce_id | não | sim | `(salesforce_id IS NOT NULL)` | `CREATE INDEX companies_org_salesforce_id_idx ON public.companies USING btree (organization_id, salesforce_id) WHERE (salesforce_id IS NOT NULL)` |
| companies_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX companies_pkey ON public.companies USING btree (id)` |
| companies_rating_idx | btree | rating | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX companies_rating_idx ON public.companies USING btree (rating DESC NULLS LAST) WHERE (deleted_at IS NULL)` |
| companies_review_count_idx | btree | review_count | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX companies_review_count_idx ON public.companies USING btree (review_count DESC NULLS LAST) WHERE (deleted_at IS NULL)` |
| idx_companies_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_active ON public.companies USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_companies_created_at | btree | created_at | não | sim |  | `CREATE INDEX idx_companies_created_at ON public.companies USING btree (created_at DESC)` |
| idx_companies_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_companies_deleted ON public.companies USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_companies_email_trgm | gin | email | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_email_trgm ON public.companies USING gin (email gin_trgm_ops) WHERE (deleted_at IS NULL)` |
| idx_companies_enriched | btree | enriched | não | sim |  | `CREATE INDEX idx_companies_enriched ON public.companies USING btree (enriched)` |
| idx_companies_ipc_score | btree | ipc_score | não | sim |  | `CREATE INDEX idx_companies_ipc_score ON public.companies USING btree (ipc_score)` |
| idx_companies_ipc_sector | btree | ipc_score, sector | não | sim |  | `CREATE INDEX idx_companies_ipc_sector ON public.companies USING btree (ipc_score DESC, sector)` |
| idx_companies_last_news_collect | btree | last_news_collect_at | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_last_news_collect ON public.companies USING btree (last_news_collect_at NULLS FIRST) WHERE (deleted_at IS NULL)` |
| idx_companies_lifecycle_stage | btree | organization_id, lifecycle_stage | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_lifecycle_stage ON public.companies USING btree (organization_id, lifecycle_stage) WHERE (deleted_at IS NULL)` |
| idx_companies_location_trgm | gin | location | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_location_trgm ON public.companies USING gin (location gin_trgm_ops) WHERE (deleted_at IS NULL)` |
| idx_companies_name_trgm | gin | name | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_name_trgm ON public.companies USING gin (name gin_trgm_ops) WHERE (deleted_at IS NULL)` |
| idx_companies_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_companies_org ON public.companies USING btree (organization_id)` |
| idx_companies_sector | btree | sector | não | sim |  | `CREATE INDEX idx_companies_sector ON public.companies USING btree (sector)` |
| idx_companies_sector_trgm | gin | sector | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_sector_trgm ON public.companies USING gin (sector gin_trgm_ops) WHERE (deleted_at IS NULL)` |
| idx_companies_source | btree | source | não | sim |  | `CREATE INDEX idx_companies_source ON public.companies USING btree (source)` |
| idx_companies_starred | btree | starred | não | sim |  | `CREATE INDEX idx_companies_starred ON public.companies USING btree (starred)` |
| idx_companies_timezone | btree | organization_id, id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_timezone ON public.companies USING btree (organization_id, id) WHERE (deleted_at IS NULL)` |
| idx_companies_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_companies_user_created ON public.companies USING btree (user_id, created_at DESC)` |
| idx_companies_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_companies_user_id ON public.companies USING btree (user_id)` |
| idx_companies_user_id_ipc_score | btree | user_id, ipc_score | não | sim |  | `CREATE INDEX idx_companies_user_id_ipc_score ON public.companies USING btree (user_id, ipc_score DESC)` |
| idx_companies_user_source | btree | user_id, source | não | sim |  | `CREATE INDEX idx_companies_user_source ON public.companies USING btree (user_id, source)` |
| idx_companies_visibility | btree | organization_id, visibility | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_companies_visibility ON public.companies USING btree (organization_id, visibility) WHERE (deleted_at IS NULL)` |
| uq_companies_org_name_source | btree | organization_id, name, source | sim | sim |  | `CREATE UNIQUE INDEX uq_companies_org_name_source ON public.companies USING btree (organization_id, name, source)` |
| uq_companies_organization_cnpj | btree | organization_id, cnpj | sim | sim | `(cnpj IS NOT NULL)` | `CREATE UNIQUE INDEX uq_companies_organization_cnpj ON public.companies USING btree (organization_id, cnpj) WHERE (cnpj IS NOT NULL)` |


## Policies (RLS)

### `Matriz permite apagar companies`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'delete'::text)` |
| WITH CHECK |  |

### `Matriz permite atualizar companies`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'update'::text)` |
| WITH CHECK | `(has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'delete'::text)))` |

### `Matriz permite inserir companies`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'create'::text)` |

### `Members view companies`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NULL) AND is_org_member(organization_id, ( SELECT auth.uid() AS uid)) AND pode_ver_registro(visibility, user_id, organization_id))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de companies`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, ( SELECT auth.uid() AS uid), 'companies'::text, 'delete'::text) OR has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role)))` |
| WITH CHECK |  |

### `Service can manage companies`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| audit_companies | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| increment_companies_version | BEFORE | UPDATE | ROW | enabled | public.increment_version |
| trg_companies_ciclo_de_vida_default | BEFORE | INSERT | ROW | enabled | public.trg_companies_ciclo_de_vida |
| trg_companies_enrichment_notify | AFTER | UPDATE | ROW | enabled | public.notify_on_enrichment |
| trg_companies_prevent_uid_change | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_companies_propaga_soft_delete | AFTER | UPDATE | ROW | enabled | public.propaga_soft_delete_stakeholders |
| trg_companies_reuniao_campanha | AFTER | UPDATE | ROW | enabled | public.trg_reuniao_campanha |
| trg_companies_score_ciclo_de_vida | AFTER | UPDATE | ROW | enabled | public.trg_companies_score_ciclo_de_vida |
| trg_companies_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_companies_validate_ipc | BEFORE | INSERT OR UPDATE | ROW | enabled | public.validate_ipc_score |
| trg_soft_delete_admin_companies | BEFORE | INSERT OR UPDATE | ROW | enabled | public.enforce_soft_delete_admin_only |
| trg_wh_companies | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.enqueue_webhook_event |
| validate_company_rating_trg | BEFORE | INSERT OR UPDATE | ROW | enabled | public.validate_company_rating |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

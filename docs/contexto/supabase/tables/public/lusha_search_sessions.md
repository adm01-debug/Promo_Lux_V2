# public.lusha_search_sessions

> Cada busca de contatos no Oraculo: o que foi pedido, quantos vieram, quantos foram enriquecidos e o estado da sessao.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `company_name` | `text` | não |  |  |  |
| 3 | `company_id` | `uuid` | sim |  |  |  |
| 4 | `lusha_company_lid` | `text` | sim |  |  |  |
| 5 | `departments_requested` | `text[]` | não | `'{}'::text[]` |  |  |
| 6 | `departments_mapped` | `text[]` | não | `'{}'::text[]` |  |  |
| 7 | `departments_not_found` | `text[]` | não | `'{}'::text[]` |  |  |
| 8 | `total_found` | `integer` | não | `0` |  |  |
| 9 | `total_enriched` | `integer` | não | `0` |  |  |
| 10 | `total_inserted_bitrix` | `integer` | não | `0` |  |  |
| 11 | `total_duplicates` | `integer` | não | `0` |  |  |
| 12 | `total_empty` | `integer` | não | `0` |  |  |
| 13 | `total_errors` | `integer` | não | `0` |  |  |
| 14 | `enrichment_rate` | `numeric(5,2)` | sim |  |  | Percentual de contatos da sessao com enrichment_status = enriched. Mantido por trigger (trg_lss_calcula_taxa / trg_lc_calcula_taxa). |
| 15 | `status` | `text` | não | `'running'::text` |  |  |
| 16 | `error_message` | `text` | sim |  |  |  |
| 17 | `bitrix_card_id` | `text` | sim |  |  |  |
| 18 | `bitrix_user_id` | `text` | sim |  |  |  |
| 19 | `started_at` | `timestamp with time zone` | não | `now()` |  |  |
| 20 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 21 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 22 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 23 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 24 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 25 | `search_type` | `text` | não | `'department_search'::text` |  |  |
| 26 | `domain_searched` | `text` | sim |  |  |  |
| 27 | `progress_pct` | `integer` | não | `0` |  |  |
| 28 | `idempotency_key` | `text` | sim |  |  |  |
| 29 | `bitrix_company_id` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lusha_search_sessions_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| lusha_search_sessions_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| lusha_search_sessions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| lusha_search_sessions_search_type_check | CHECK | `CHECK (search_type = ANY (ARRAY['department_search'::text, 'decision_makers_domain'::text]))` |  |  | sim |
| lusha_search_sessions_status_check | CHECK | `CHECK (status = ANY (ARRAY['running'::text, 'completed'::text, 'error'::text, 'cancelled'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.lusha_contacts | lusha_contacts_session_id_fkey | session_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_lss_bitrix | btree | bitrix_card_id | não | sim | `(bitrix_card_id IS NOT NULL)` | `CREATE INDEX idx_lss_bitrix ON public.lusha_search_sessions USING btree (bitrix_card_id) WHERE (bitrix_card_id IS NOT NULL)` |
| idx_lss_company | btree | company_id | não | sim |  | `CREATE INDEX idx_lss_company ON public.lusha_search_sessions USING btree (company_id)` |
| idx_lss_created | btree | created_at | não | sim |  | `CREATE INDEX idx_lss_created ON public.lusha_search_sessions USING btree (created_at DESC)` |
| idx_lss_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_lss_org ON public.lusha_search_sessions USING btree (organization_id)` |
| idx_lss_status | btree | status | não | sim |  | `CREATE INDEX idx_lss_status ON public.lusha_search_sessions USING btree (status)` |
| idx_lusha_search_sessions_org_idem | btree | organization_id, idempotency_key | não | sim | `(idempotency_key IS NOT NULL)` | `CREATE INDEX idx_lusha_search_sessions_org_idem ON public.lusha_search_sessions USING btree (organization_id, idempotency_key) WHERE (idempotency_key IS NOT NULL)` |
| idx_lusha_sessions_user | btree | user_id | não | sim |  | `CREATE INDEX idx_lusha_sessions_user ON public.lusha_search_sessions USING btree (user_id)` |
| lusha_search_sessions_idem_uk | btree | idempotency_key | sim | sim | `(idempotency_key IS NOT NULL)` | `CREATE UNIQUE INDEX lusha_search_sessions_idem_uk ON public.lusha_search_sessions USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL)` |
| lusha_search_sessions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lusha_search_sessions_pkey ON public.lusha_search_sessions USING btree (id)` |


## Policies (RLS)

### `lss_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `lss_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | public |
| USING |  |
| WITH CHECK | `((user_id = auth.uid()) AND (organization_id = default_org_for_current_user()))` |

### `lss_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `lss_service_role`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `lss_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_lss_calcula_taxa | AFTER | INSERT OR UPDATE | ROW | enabled | public.atualiza_taxa_da_sessao_lusha |
| trg_lss_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

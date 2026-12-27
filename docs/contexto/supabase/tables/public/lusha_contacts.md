# public.lusha_contacts

> Contato devolvido pelo Oraculo (Lusha): nome, cargo, area, e-mail, telefone e o payload bruto do provedor.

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
| usada por views | public.v_lusha_cache_stats, public.v_lux_enrichment_health |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `session_id` | `uuid` | sim |  |  |  |
| 3 | `company_id` | `uuid` | sim |  |  |  |
| 4 | `stakeholder_id` | `uuid` | sim |  |  |  |
| 5 | `lusha_company_name` | `text` | não |  |  |  |
| 6 | `lusha_company_lid` | `text` | sim |  |  |  |
| 7 | `full_name` | `text` | não |  |  |  |
| 8 | `first_name` | `text` | sim |  |  |  |
| 9 | `job_title` | `text` | sim |  |  |  |
| 10 | `department_pt` | `text` | sim |  |  |  |
| 11 | `department_en` | `text` | sim |  |  |  |
| 12 | `seniority` | `text` | sim |  |  |  |
| 13 | `linkedin_url` | `text` | sim |  |  |  |
| 14 | `email` | `text` | sim |  |  |  |
| 15 | `email_source` | `text` | sim |  |  | De onde veio o email: leadcontact, payload_emails, previous_job, lusha_reveal ou permutacao (candidato gerado e confirmado por sondagem SMTP). |
| 16 | `phone_raw` | `text` | sim |  |  |  |
| 17 | `phone_formatted` | `text` | sim |  |  |  |
| 18 | `phone_source` | `text` | sim |  |  |  |
| 19 | `enrichment_status` | `text` | não | `'pending'::text` |  |  |
| 20 | `bitrix_contact_id` | `text` | sim |  |  |  |
| 21 | `bitrix_card_id` | `text` | sim |  |  |  |
| 22 | `is_duplicate` | `boolean` | não | `false` |  |  |
| 23 | `has_email` | `boolean` | sim |  |  |  |
| 24 | `has_phone` | `boolean` | sim |  |  |  |
| 25 | `confidence_score` | `integer` | sim | `50` |  |  |
| 26 | `raw_lusha_payload` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 27 | `raw_leadcontact_email` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 28 | `raw_leadcontact_phone` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 29 | `n8n_workflow_id` | `text` | sim |  |  |  |
| 30 | `n8n_execution_id` | `text` | sim |  |  |  |
| 31 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 32 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 33 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 34 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 35 | `linkedin_followers_count` | `integer` | sim |  |  |  |
| 36 | `linkedin_connections_count` | `integer` | sim |  |  |  |
| 37 | `linkedin_skills` | `text[]` | sim |  |  |  |
| 38 | `linkedin_certifications` | `text[]` | sim |  |  |  |
| 39 | `linkedin_courses` | `text[]` | sim |  |  |  |
| 40 | `linkedin_awards` | `text[]` | sim |  |  |  |
| 41 | `x_url` | `text` | sim |  |  |  |
| 42 | `company_locations` | `jsonb` | sim |  |  |  |
| 43 | `company_type` | `text` | sim |  |  |  |
| 44 | `company_linkedin_followers` | `integer` | sim |  |  |  |
| 45 | `company_email_domain` | `text` | sim |  |  |  |
| 46 | `lusha_popularity_tier` | `text` | sim |  |  |  |
| 47 | `company_linkedin_url` | `text` | sim |  |  |  |
| 48 | `dedup_hash` | `text` | sim |  |  |  |
| 49 | `last_enriched_at` | `timestamp with time zone` | sim |  |  |  |
| 50 | `enrichment_attempts` | `integer` | não | `0` |  |  |
| 51 | `last_error` | `text` | sim |  |  |  |
| 52 | `linkedin_public_id` | `text` | sim |  |  |  |
| 53 | `data_freshness_ttl` | `integer` | não | `90` |  |  |
| 54 | `last_recheck_at` | `timestamp with time zone` | sim |  |  |  |
| 55 | `contact_source` | `text` | não | `'lusha'::text` |  |  |
| 56 | `bitrix_stage_id` | `text` | sim |  |  | Estagio do card no SPA do Bitrix (DT1328_284:*), sincronizado pelo bitrix-pull. Fonte da verdade e o Bitrix. |
| 57 | `bitrix_synced_at` | `timestamp with time zone` | sim |  |  | Ultima leitura do contato/card no Bitrix pelo bitrix-pull. |
| 58 | `email_validation_status` | `text` | sim |  |  | Veredito de email-verify: valido, invalido ou inexistente (SMTP recusou a caixa). Nulo = nunca verificado. |
| 59 | `email_validated_at` | `timestamp with time zone` | sim |  |  | Quando o email_validation_status foi calculado. |
| 60 | `crm_contact_id` | `uuid` | sim |  |  | Contato do funil interno (stakeholders.id) equivalente ao antigo contato do Bitrix. |
| 61 | `crm_card_id` | `uuid` | sim |  |  | Negocio no funil interno (deals.id) equivalente ao antigo card do Bitrix. |
| 62 | `card_stage` | `text` | sim |  |  | Nome da etapa do card no funil interno, atualizado pelo oracle-pull-crm. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lusha_contacts_bitrix_exige_dado | CHECK | `CHECK (enrichment_status IS NULL OR (enrichment_status <> ALL (ARRAY['pushing_bitrix'::text, 'sent_to_bitrix'::text])) OR email IS NOT NULL OR phone_formatted IS NOT NULL)` |  |  | sim |
| lusha_contacts_bitrix_exige_id | CHECK | `CHECK (enrichment_status IS NULL OR (enrichment_status <> ALL (ARRAY['sent_to_bitrix'::text, 'bitrix_duplicate'::text])) OR bitrix_contact_id IS NOT NULL AND bitrix_contact_id <> ''::text)` |  |  | sim |
| lusha_contacts_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| lusha_contacts_confidence_score_check | CHECK | `CHECK (confidence_score >= 0 AND confidence_score <= 100)` |  |  | sim |
| lusha_contacts_contact_source_check | CHECK | `CHECK (contact_source = ANY (ARRAY['lusha'::text, 'apollo'::text]))` |  |  | sim |
| lusha_contacts_crm_card_id_fkey | FOREIGN KEY | `FOREIGN KEY (crm_card_id) REFERENCES deals(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| lusha_contacts_crm_contact_id_fkey | FOREIGN KEY | `FOREIGN KEY (crm_contact_id) REFERENCES stakeholders(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| lusha_contacts_crm_exige_dado | CHECK | `CHECK (enrichment_status IS NULL OR (enrichment_status <> ALL (ARRAY['pushing_crm'::text, 'sent_to_crm'::text])) OR email IS NOT NULL OR phone_formatted IS NOT NULL)` |  |  | sim |
| lusha_contacts_crm_exige_id | CHECK | `CHECK (enrichment_status IS NULL OR (enrichment_status <> ALL (ARRAY['sent_to_crm'::text, 'crm_duplicate'::text])) OR crm_contact_id IS NOT NULL)` |  |  | sim |
| lusha_contacts_email_source_chk | CHECK | `CHECK (email_source IS NULL OR (email_source = ANY (ARRAY['leadcontact'::text, 'payload_emails'::text, 'previous_job'::text, 'lusha_reveal'::text, 'permutacao'::text])))` |  |  | sim |
| lusha_contacts_email_validation_status_chk | CHECK | `CHECK (email_validation_status IS NULL OR (email_validation_status = ANY (ARRAY['valido'::text, 'invalido'::text, 'inexistente'::text])))` |  |  | sim |
| lusha_contacts_enrichment_status_chk | CHECK | `CHECK (enrichment_status IS NULL OR (enrichment_status = ANY (ARRAY['pending'::text, 'pending_enrichment'::text, 'enriching'::text, 'enriched'::text, 'not_found'::text, 'empty'::text, 'error'::text, 'error_auth'::text, 'error_rate_limit'::text, 'error_other'::text, 'error_bitrix'::text, 'same_session_dedup'::text, 'duplicate'::text, 'bitrix_duplicate'::text, 'revealed'::text, 'failed'::text, 'pushing_bitrix'::text, 'sent_to_bitrix'::text, 'pushing_crm'::text, 'sent_to_crm'::text, 'crm_duplicate'::text, 'error_crm'::text])))` |  |  | sim |
| lusha_contacts_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| lusha_contacts_phone_source_chk | CHECK | `CHECK (phone_source IS NULL OR (phone_source = ANY (ARRAY['leadcontact'::text, 'payload_phones'::text, 'lusha_reveal'::text])))` |  |  | sim |
| lusha_contacts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| lusha_contacts_session_id_fkey | FOREIGN KEY | `FOREIGN KEY (session_id) REFERENCES lusha_search_sessions(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| lusha_contacts_stakeholder_id_fkey | FOREIGN KEY | `FOREIGN KEY (stakeholder_id) REFERENCES stakeholders(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_lc_bitrix_card | btree | bitrix_card_id | não | sim | `(bitrix_card_id IS NOT NULL)` | `CREATE INDEX idx_lc_bitrix_card ON public.lusha_contacts USING btree (bitrix_card_id) WHERE (bitrix_card_id IS NOT NULL)` |
| idx_lc_company_org | btree | organization_id, company_id, enrichment_status | não | sim |  | `CREATE INDEX idx_lc_company_org ON public.lusha_contacts USING btree (organization_id, company_id, enrichment_status)` |
| idx_lc_dept_org | btree | organization_id, department_en, enrichment_status | não | sim |  | `CREATE INDEX idx_lc_dept_org ON public.lusha_contacts USING btree (organization_id, department_en, enrichment_status)` |
| idx_lc_email | btree | organization_id, email | não | sim | `(email IS NOT NULL)` | `CREATE INDEX idx_lc_email ON public.lusha_contacts USING btree (organization_id, email) WHERE (email IS NOT NULL)` |
| idx_lc_linkedin_followers | btree | linkedin_followers_count | não | sim | `(linkedin_followers_count IS NOT NULL)` | `CREATE INDEX idx_lc_linkedin_followers ON public.lusha_contacts USING btree (linkedin_followers_count DESC) WHERE (linkedin_followers_count IS NOT NULL)` |
| idx_lc_linkedin_url_org | btree | organization_id, linkedin_url | não | sim | `(linkedin_url IS NOT NULL)` | `CREATE INDEX idx_lc_linkedin_url_org ON public.lusha_contacts USING btree (organization_id, linkedin_url) WHERE (linkedin_url IS NOT NULL)` |
| idx_lc_pushing_bitrix | btree | updated_at | não | sim | `(enrichment_status = 'pushing_bitrix'::text)` | `CREATE INDEX idx_lc_pushing_bitrix ON public.lusha_contacts USING btree (updated_at) WHERE (enrichment_status = 'pushing_bitrix'::text)` |
| idx_lc_raw_payload_gin | gin | raw_lusha_payload | não | sim | `(raw_lusha_payload IS NOT NULL)` | `CREATE INDEX idx_lc_raw_payload_gin ON public.lusha_contacts USING gin (raw_lusha_payload) WHERE (raw_lusha_payload IS NOT NULL)` |
| idx_lc_session | btree | session_id | não | sim | `(session_id IS NOT NULL)` | `CREATE INDEX idx_lc_session ON public.lusha_contacts USING btree (session_id) WHERE (session_id IS NOT NULL)` |
| idx_lc_skills | gin | linkedin_skills | não | sim | `(linkedin_skills IS NOT NULL)` | `CREATE INDEX idx_lc_skills ON public.lusha_contacts USING gin (linkedin_skills) WHERE (linkedin_skills IS NOT NULL)` |
| idx_lc_status_created | btree | enrichment_status, created_at | não | sim |  | `CREATE INDEX idx_lc_status_created ON public.lusha_contacts USING btree (enrichment_status, created_at DESC)` |
| idx_lc_unique_linkedin_org | btree | organization_id, linkedin_url | sim | sim | `((linkedin_url IS NOT NULL) AND (is_duplicate = false))` | `CREATE UNIQUE INDEX idx_lc_unique_linkedin_org ON public.lusha_contacts USING btree (organization_id, linkedin_url) WHERE ((linkedin_url IS NOT NULL) AND (is_duplicate = false))` |
| idx_lc_user | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_lc_user ON public.lusha_contacts USING btree (user_id, created_at DESC)` |
| idx_lusha_contacts_bitrix_contact_id | btree | bitrix_contact_id | não | sim | `((bitrix_contact_id IS NOT NULL) AND (bitrix_contact_id <> ''::text))` | `CREATE INDEX idx_lusha_contacts_bitrix_contact_id ON public.lusha_contacts USING btree (bitrix_contact_id) WHERE ((bitrix_contact_id IS NOT NULL) AND (bitrix_contact_id <> ''::text))` |
| idx_lusha_contacts_company_id | btree | company_id | não | sim |  | `CREATE INDEX idx_lusha_contacts_company_id ON public.lusha_contacts USING btree (company_id)` |
| idx_lusha_contacts_crm_card | btree | crm_card_id | não | sim | `(crm_card_id IS NOT NULL)` | `CREATE INDEX idx_lusha_contacts_crm_card ON public.lusha_contacts USING btree (crm_card_id) WHERE (crm_card_id IS NOT NULL)` |
| idx_lusha_contacts_crm_contact | btree | crm_contact_id | não | sim | `(crm_contact_id IS NOT NULL)` | `CREATE INDEX idx_lusha_contacts_crm_contact ON public.lusha_contacts USING btree (crm_contact_id) WHERE (crm_contact_id IS NOT NULL)` |
| idx_lusha_contacts_dedup_hash | btree | dedup_hash | não | sim | `((dedup_hash IS NOT NULL) AND (dedup_hash <> ''::text))` | `CREATE INDEX idx_lusha_contacts_dedup_hash ON public.lusha_contacts USING btree (dedup_hash) WHERE ((dedup_hash IS NOT NULL) AND (dedup_hash <> ''::text))` |
| idx_lusha_contacts_email_recusado | btree | organization_id | não | sim | `(email_validation_status = ANY (ARRAY['invalido'::text, 'inexistente'::text]))` | `CREATE INDEX idx_lusha_contacts_email_recusado ON public.lusha_contacts USING btree (organization_id) WHERE (email_validation_status = ANY (ARRAY['invalido'::text, 'inexistente'::text]))` |
| idx_lusha_contacts_linkedin_cache | btree | last_enriched_at | não | sim | `((linkedin_url IS NOT NULL) AND (btrim(linkedin_url) <> ''::text) AND (last_enriched_at IS NOT NULL))` | `CREATE INDEX idx_lusha_contacts_linkedin_cache ON public.lusha_contacts USING btree (lower(rtrim(btrim(linkedin_url), '/'::text)), last_enriched_at DESC) WHERE ((linkedin_url IS NOT NULL) AND (btrim(linkedin_url) <> ''::text) AND (last_enriched_at IS NOT NULL))` |
| idx_lusha_contacts_org_pending | btree | organization_id | não | sim | `(enrichment_status = 'pending_enrichment'::text)` | `CREATE INDEX idx_lusha_contacts_org_pending ON public.lusha_contacts USING btree (organization_id) WHERE (enrichment_status = 'pending_enrichment'::text)` |
| idx_lusha_contacts_org_status | btree | organization_id, enrichment_status | não | sim | `(enrichment_status IS NOT NULL)` | `CREATE INDEX idx_lusha_contacts_org_status ON public.lusha_contacts USING btree (organization_id, enrichment_status) WHERE (enrichment_status IS NOT NULL)` |
| idx_lusha_contacts_org_status_queue | btree | organization_id, enrichment_status, created_at | não | sim |  | `CREATE INDEX idx_lusha_contacts_org_status_queue ON public.lusha_contacts USING btree (organization_id, enrichment_status, created_at DESC)` |
| idx_lusha_contacts_push_queue | btree | organization_id, enrichment_status | não | sim | `(enrichment_status = ANY (ARRAY['enriched'::text, 'pushing_bitrix'::text, 'error_bitrix'::text]))` | `CREATE INDEX idx_lusha_contacts_push_queue ON public.lusha_contacts USING btree (organization_id, enrichment_status) WHERE (enrichment_status = ANY (ARRAY['enriched'::text, 'pushing_bitrix'::text, 'error_bitrix'::text]))` |
| idx_lusha_contacts_session_id | btree | session_id, created_at | não | sim | `(session_id IS NOT NULL)` | `CREATE INDEX idx_lusha_contacts_session_id ON public.lusha_contacts USING btree (session_id, created_at DESC) WHERE (session_id IS NOT NULL)` |
| idx_lusha_contacts_source_apollo | btree | organization_id, created_at | não | sim | `(contact_source = 'apollo'::text)` | `CREATE INDEX idx_lusha_contacts_source_apollo ON public.lusha_contacts USING btree (organization_id, created_at DESC) WHERE (contact_source = 'apollo'::text)` |
| idx_lusha_contacts_stakeholder_id | btree | stakeholder_id | não | sim |  | `CREATE INDEX idx_lusha_contacts_stakeholder_id ON public.lusha_contacts USING btree (stakeholder_id)` |
| idx_lusha_contacts_unique_per_org | btree | organization_id | sim | sim | `((linkedin_url IS NOT NULL) AND (btrim(linkedin_url) <> ''::text))` | `CREATE UNIQUE INDEX idx_lusha_contacts_unique_per_org ON public.lusha_contacts USING btree (organization_id, lower(rtrim(btrim(linkedin_url), '/'::text))) WHERE ((linkedin_url IS NOT NULL) AND (btrim(linkedin_url) <> ''::text))` |
| idx_lusha_contacts_user | btree | user_id | não | sim |  | `CREATE INDEX idx_lusha_contacts_user ON public.lusha_contacts USING btree (user_id)` |
| lusha_contacts_company_linkedin_url_idx | btree | company_linkedin_url | não | sim | `(company_linkedin_url IS NOT NULL)` | `CREATE INDEX lusha_contacts_company_linkedin_url_idx ON public.lusha_contacts USING btree (company_linkedin_url) WHERE (company_linkedin_url IS NOT NULL)` |
| lusha_contacts_dedup_hash_idx | btree | dedup_hash | não | sim | `(dedup_hash IS NOT NULL)` | `CREATE INDEX lusha_contacts_dedup_hash_idx ON public.lusha_contacts USING btree (dedup_hash) WHERE (dedup_hash IS NOT NULL)` |
| lusha_contacts_org_linkedin_uk | btree | organization_id, linkedin_public_id | sim | sim |  | `CREATE UNIQUE INDEX lusha_contacts_org_linkedin_uk ON public.lusha_contacts USING btree (organization_id, linkedin_public_id)` |
| lusha_contacts_org_name_title_no_li_uk | btree | organization_id | sim | sim | `(linkedin_public_id IS NULL)` | `CREATE UNIQUE INDEX lusha_contacts_org_name_title_no_li_uk ON public.lusha_contacts USING btree (organization_id, lower(TRIM(BOTH FROM full_name)), lower(COALESCE(TRIM(BOTH FROM job_title), ''::text))) WHERE (linkedin_public_id IS NULL)` |
| lusha_contacts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lusha_contacts_pkey ON public.lusha_contacts USING btree (id)` |
| lusha_contacts_status_org_idx | btree | organization_id, enrichment_status | não | sim |  | `CREATE INDEX lusha_contacts_status_org_idx ON public.lusha_contacts USING btree (organization_id, enrichment_status)` |


## Policies (RLS)

### `lc_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `lc_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((user_id = auth.uid()) AND has_org_role(organization_id, auth.uid(), 'viewer'::app_role))` |

### `lc_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((user_id = auth.uid()) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `lc_service_role`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `lc_update`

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
| trg_audit_lusha_contacts | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.auditar_contato_lusha |
| trg_lc_calcula_taxa | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.atualiza_taxa_da_sessao_do_contato |
| trg_lc_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

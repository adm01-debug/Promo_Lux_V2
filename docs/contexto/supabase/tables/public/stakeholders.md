# public.stakeholders

> Pessoa de contato dentro de uma empresa prospectada (cargo, area, senioridade, e-mail, telefone, LinkedIn).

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
| 2 | `company_id` | `uuid` | sim |  |  |  |
| 3 | `full_name` | `text` | não |  |  |  |
| 4 | `role` | `text` | sim |  |  |  |
| 5 | `department` | `text` | sim |  |  |  |
| 6 | `seniority` | `text` | sim | `'unknown'::text` |  |  |
| 7 | `email` | `text` | sim |  |  |  |
| 8 | `phone` | `text` | sim |  |  |  |
| 9 | `linkedin_url` | `text` | sim |  |  |  |
| 10 | `avatar_url` | `text` | sim |  |  |  |
| 11 | `confidence_score` | `integer` | sim | `50` |  |  |
| 12 | `source` | `text` | sim | `'manual'::text` |  |  |
| 13 | `tags` | `text[]` | sim | `'{}'::text[]` |  |  |
| 14 | `notes` | `text` | sim |  |  |  |
| 15 | `last_contacted_at` | `timestamp with time zone` | sim |  |  |  |
| 16 | `raw_data` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 18 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 19 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 20 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 21 | `deleted_at` | `timestamp with time zone` | sim |  |  | Etapa 131: preenchido junto com a empresa (gatilho em companies). Nao ha tela de lixeira de contato: ele volta quando a empresa e restaurada. |
| 22 | `hubspot_id` | `text` | sim |  |  | G6: id do contato no HubSpot, preenchido pela hubspot-sync. Vazio = ainda nao sincronizado. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| stakeholders_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| stakeholders_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| stakeholders_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| stakeholders_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_recipients | campaign_recipients_stakeholder_id_fkey | stakeholder_id | SET NULL |
| public.consent_records | consent_records_stakeholder_id_fkey | stakeholder_id | SET NULL |
| public.deals | deals_stakeholder_id_fkey | stakeholder_id | SET NULL |
| public.lead_scores | lead_scores_stakeholder_id_fkey | stakeholder_id | CASCADE |
| public.lusha_contacts | lusha_contacts_crm_contact_id_fkey | crm_contact_id | SET NULL |
| public.lusha_contacts | lusha_contacts_stakeholder_id_fkey | stakeholder_id | SET NULL |
| public.next_best_actions | next_best_actions_stakeholder_id_fkey | stakeholder_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_stakeholders_company | btree | company_id | não | sim |  | `CREATE INDEX idx_stakeholders_company ON public.stakeholders USING btree (company_id)` |
| idx_stakeholders_company_vivos | btree | company_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_stakeholders_company_vivos ON public.stakeholders USING btree (company_id) WHERE (deleted_at IS NULL)` |
| idx_stakeholders_department | btree | department | não | sim |  | `CREATE INDEX idx_stakeholders_department ON public.stakeholders USING btree (department)` |
| idx_stakeholders_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_stakeholders_org ON public.stakeholders USING btree (organization_id)` |
| idx_stakeholders_role | btree | role | não | sim |  | `CREATE INDEX idx_stakeholders_role ON public.stakeholders USING btree (role)` |
| idx_stakeholders_seniority | btree | seniority | não | sim |  | `CREATE INDEX idx_stakeholders_seniority ON public.stakeholders USING btree (seniority)` |
| idx_stakeholders_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_stakeholders_user_created ON public.stakeholders USING btree (user_id, created_at DESC)` |
| idx_stakeholders_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_stakeholders_user_id ON public.stakeholders USING btree (user_id)` |
| stakeholders_org_hubspot_id_uk | btree | organization_id, hubspot_id | sim | sim | `(hubspot_id IS NOT NULL)` | `CREATE UNIQUE INDEX stakeholders_org_hubspot_id_uk ON public.stakeholders USING btree (organization_id, hubspot_id) WHERE (hubspot_id IS NOT NULL)` |
| stakeholders_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX stakeholders_pkey ON public.stakeholders USING btree (id)` |


## Policies (RLS)

### `Matriz permite apagar stakeholders`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'delete'::text)` |
| WITH CHECK |  |

### `Matriz permite atualizar stakeholders`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'update'::text)` |
| WITH CHECK | `(has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'delete'::text)))` |

### `Matriz permite inserir stakeholders`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'stakeholders'::text, 'create'::text)` |

### `Members view stakeholders`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, ( SELECT auth.uid() AS uid)) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Service can manage stakeholders`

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
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_stakeholders | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_prevent_user_id_change_stakeholders | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_stakeholders_herda_soft_delete | BEFORE | INSERT | ROW | enabled | public.herda_soft_delete_da_empresa |
| trg_stakeholders_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_wh_stakeholders | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.enqueue_webhook_event |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.deals

> Negociacao do funil de vendas: valor, etapa, empresa, contato, previsao de fechamento e tags.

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
| usada por views | public.deal_lost_reason_stats, public.org_leaderboard, public.sales_goal_progress |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `stage_id` | `uuid` | não |  |  |  |
| 4 | `title` | `text` | não |  |  |  |
| 5 | `description` | `text` | sim |  |  |  |
| 6 | `value` | `numeric` | sim | `0` |  |  |
| 7 | `currency` | `text` | não | `'BRL'::text` |  |  |
| 8 | `company_id` | `uuid` | sim |  |  |  |
| 9 | `stakeholder_id` | `uuid` | sim |  |  |  |
| 10 | `expected_close_date` | `date` | sim |  |  |  |
| 11 | `closed_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `priority` | `text` | não | `'medium'::text` |  |  |
| 13 | `tags` | `text[]` | sim | `'{}'::text[]` |  |  |
| 14 | `position` | `integer` | não | `0` |  |  |
| 15 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 16 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 18 | `version` | `integer` | não | `1` |  |  |
| 19 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |
| 20 | `lost_reason_id` | `uuid` | sim |  |  |  |
| 21 | `lost_notes` | `text` | sim |  |  |  |
| 22 | `hubspot_id` | `text` | sim |  |  | Item 39: id do negocio no HubSpot, preenchido pela hubspot-sync. Vazio = ainda nao sincronizado. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deals_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| deals_currency_lista | CHECK | `CHECK (currency = ANY (ARRAY['BRL'::text, 'USD'::text, 'EUR'::text, 'GBP'::text, 'ARS'::text, 'CLP'::text, 'COP'::text, 'MXN'::text, 'PYG'::text, 'UYU'::text]))` |  |  | sim |
| deals_lost_reason_id_fkey | FOREIGN KEY | `FOREIGN KEY (lost_reason_id) REFERENCES deal_lost_reasons(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| deals_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| deals_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| deals_priority_check | CHECK | `CHECK (priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text]))` |  |  | sim |
| deals_stage_id_fkey | FOREIGN KEY | `FOREIGN KEY (stage_id) REFERENCES deal_stages(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| deals_stakeholder_id_fkey | FOREIGN KEY | `FOREIGN KEY (stakeholder_id) REFERENCES stakeholders(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_meetings | campaign_meetings_deal_id_fkey | deal_id | SET NULL |
| public.deal_activities | deal_activities_deal_id_fkey | deal_id | CASCADE |
| public.deal_predictions | deal_predictions_deal_id_fkey | deal_id | CASCADE |
| public.deal_tasks | deal_tasks_deal_id_fkey | deal_id | CASCADE |
| public.lusha_contacts | lusha_contacts_crm_card_id_fkey | crm_card_id | SET NULL |
| public.next_best_actions | next_best_actions_deal_id_fkey | deal_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deals_org_hubspot_id_uk | btree | organization_id, hubspot_id | sim | sim | `(hubspot_id IS NOT NULL)` | `CREATE UNIQUE INDEX deals_org_hubspot_id_uk ON public.deals USING btree (organization_id, hubspot_id) WHERE (hubspot_id IS NOT NULL)` |
| deals_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deals_pkey ON public.deals USING btree (id)` |
| idx_deals_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_deals_active ON public.deals USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_deals_company | btree | company_id | não | sim |  | `CREATE INDEX idx_deals_company ON public.deals USING btree (company_id)` |
| idx_deals_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_deals_deleted ON public.deals USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_deals_lost_reason | btree | lost_reason_id | não | sim | `(lost_reason_id IS NOT NULL)` | `CREATE INDEX idx_deals_lost_reason ON public.deals USING btree (lost_reason_id) WHERE (lost_reason_id IS NOT NULL)` |
| idx_deals_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_deals_org ON public.deals USING btree (organization_id)` |
| idx_deals_stage | btree | stage_id | não | sim |  | `CREATE INDEX idx_deals_stage ON public.deals USING btree (stage_id)` |
| idx_deals_stakeholder | btree | stakeholder_id | não | sim |  | `CREATE INDEX idx_deals_stakeholder ON public.deals USING btree (stakeholder_id)` |
| idx_deals_user_stage | btree | user_id, stage_id, position | não | sim |  | `CREATE INDEX idx_deals_user_stage ON public.deals USING btree (user_id, stage_id, "position")` |


## Policies (RLS)

### `Matriz permite apagar deals`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, auth.uid(), 'deals'::text, 'delete'::text)` |
| WITH CHECK |  |

### `Matriz permite atualizar deals`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, auth.uid(), 'deals'::text, 'update'::text)` |
| WITH CHECK | `(has_permission(organization_id, auth.uid(), 'deals'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'deals'::text, 'delete'::text)))` |

### `Matriz permite inserir deals`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_permission(organization_id, auth.uid(), 'deals'::text, 'create'::text)` |

### `Members view deals`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND deal_visivel(company_id, user_id, organization_id))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de deals`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'deals'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| WITH CHECK |  |

### `Service manage deals`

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
| increment_deals_version | BEFORE | UPDATE | ROW | enabled | public.increment_version |
| trg_audit_deals | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| trg_deal_ciclo_de_vida | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.trg_deal_ciclo_de_vida |
| trg_deal_stage_change | AFTER | UPDATE | ROW | enabled | public.log_deal_stage_change |
| trg_deals_a_valida_transicao_etapa | BEFORE | UPDATE | ROW | enabled | public.validate_deal_stage_transition |
| trg_deals_b_exige_motivo_perda | BEFORE | UPDATE | ROW | enabled | public.require_lost_reason_on_loss |
| trg_deals_b_exige_motivo_perda_insert | BEFORE | INSERT | ROW | enabled | public.require_lost_reason_on_loss |
| trg_deals_set_closed_at | BEFORE | UPDATE | ROW | enabled | public.set_deal_closed_at |
| trg_deals_set_closed_at_insert | BEFORE | INSERT | ROW | enabled | public.set_deal_closed_at_insert |
| trg_deals_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_soft_delete_admin_deals | BEFORE | INSERT OR UPDATE | ROW | enabled | public.enforce_soft_delete_admin_only |
| trg_wh_deals | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.enqueue_webhook_event |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

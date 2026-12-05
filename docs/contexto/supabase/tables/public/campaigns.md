# public.campaigns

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
| 2 | `name` | `text` | não |  |  |  |
| 3 | `status` | `campaign_status` | não | `'draft'::campaign_status` |  | Etapa 109: tipo campaign_status (draft, active, paused, completed, archived). O enum ja barra valor fora da lista -- nao existe CHECK adicional. |
| 4 | `prospects` | `integer` | não | `0` |  |  |
| 5 | `sent` | `integer` | não | `0` |  |  |
| 6 | `opened` | `integer` | não | `0` |  |  |
| 7 | `replied` | `integer` | não | `0` |  |  |
| 8 | `meetings` | `integer` | não | `0` |  |  |
| 9 | `sequence` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 10 | `start_date` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 14 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 15 | `failed` | `integer` | não | `0` |  |  |
| 16 | `bounced` | `integer` | não | `0` |  |  |
| 17 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |
| 18 | `ab_test_enabled` | `boolean` | não | `false` |  |  |
| 19 | `ab_min_sample` | `integer` | não | `20` |  |  |
| 20 | `ab_winner_metric` | `text` | não | `'reply'::text` |  |  |
| 21 | `ab_winner_variant` | `text` | sim |  |  |  |
| 22 | `ab_winner_decided_at` | `timestamp with time zone` | sim |  |  |  |
| 23 | `ab_min_confidence` | `numeric` | não | `0.95` |  |  |
| 24 | `ab_winner_p_value` | `numeric` | sim |  |  |  |
| 25 | `ab_winner_lift` | `numeric` | sim |  |  |  |
| 26 | `ab_winner_reason` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaigns_ab_min_confidence_check | CHECK | `CHECK (ab_min_confidence > 0.5 AND ab_min_confidence < 1::numeric)` |  |  | sim |
| campaigns_ab_winner_metric_check | CHECK | `CHECK (ab_winner_metric = ANY (ARRAY['open'::text, 'click'::text, 'reply'::text]))` |  |  | sim |
| campaigns_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| campaigns_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| campaigns_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_events | campaign_events_campaign_id_fkey | campaign_id | CASCADE |
| public.campaign_messages | campaign_messages_campaign_id_fkey | campaign_id | CASCADE |
| public.campaign_recipients | campaign_recipients_campaign_id_fkey | campaign_id | CASCADE |
| public.campaign_replies | campaign_replies_campaign_id_fkey | campaign_id | CASCADE |
| public.campaign_warmup_state | campaign_warmup_state_campaign_id_fkey | campaign_id | CASCADE |
| public.email_suppressions | email_suppressions_source_campaign_id_fkey | source_campaign_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaigns_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaigns_pkey ON public.campaigns USING btree (id)` |
| idx_campaigns_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_campaigns_active ON public.campaigns USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_campaigns_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_campaigns_deleted ON public.campaigns USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_campaigns_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_campaigns_org ON public.campaigns USING btree (organization_id)` |
| idx_campaigns_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_campaigns_user_created ON public.campaigns USING btree (user_id, created_at DESC)` |
| idx_campaigns_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_campaigns_user_id ON public.campaigns USING btree (user_id)` |


## Policies (RLS)

### `Admins delete campaigns`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view campaigns`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `SDR+ insert campaigns`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update campaigns`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `Service can manage campaigns`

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
| audit_campaigns | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| prevent_user_id_change_campaigns | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_campaigns_prevent_uid_change | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_campaigns_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_prevent_user_id_change_campaigns | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_soft_delete_admin_campaigns | BEFORE | INSERT OR UPDATE | ROW | enabled | public.enforce_soft_delete_admin_only |


## Grants

| role | privilégios |
|---|---|
| anon | SELECT |
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.campaigns

> Campanha de prospeccao por e-mail: sequencia de passos, publico, periodo e os numeros consolidados (enviados, abertos, respondidos, reunioes).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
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
| 27 | `send_window_enabled` | `boolean` | não | `false` |  | Quando true, o disparo so acontece dentro da janela local do destinatario (C6). |
| 28 | `send_window_start` | `smallint` | não | `8` |  | Hora local (0-23) em que a janela abre. |
| 29 | `send_window_end` | `smallint` | não | `18` |  | Hora local (1-24) em que a janela fecha (exclusiva). |
| 30 | `send_window_days` | `smallint[]` | não | `'{1,2,3,4,5}'::smallint[]` |  | Dias da semana permitidos, ISO: 1=segunda ... 7=domingo. |
| 31 | `visibility` | `text` | não | `'org'::text` |  | private = só o dono; team = membros de um time do dono; org = toda a organização (default). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaigns_ab_min_confidence_check | CHECK | `CHECK (ab_min_confidence > 0.5 AND ab_min_confidence < 1::numeric)` |  |  | sim |
| campaigns_ab_winner_metric_check | CHECK | `CHECK (ab_winner_metric = ANY (ARRAY['open'::text, 'click'::text, 'reply'::text]))` |  |  | sim |
| campaigns_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| campaigns_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| campaigns_send_window_dias_check | CHECK | `CHECK (send_window_days <@ ARRAY[1::smallint, 2::smallint, 3::smallint, 4::smallint, 5::smallint, 6::smallint, 7::smallint])` |  |  | sim |
| campaigns_send_window_horas_check | CHECK | `CHECK (send_window_start >= 0 AND send_window_end <= 24 AND send_window_start < send_window_end)` |  |  | sim |
| campaigns_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaigns_visibility_check | CHECK | `CHECK (visibility = ANY (ARRAY['private'::text, 'team'::text, 'org'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_events | campaign_events_campaign_id_fkey | campaign_id | CASCADE |
| public.campaign_meetings | campaign_meetings_campaign_id_fkey | campaign_id | CASCADE |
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

### `Matriz permite apagar campaigns`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, auth.uid(), 'campaigns'::text, 'delete'::text)` |
| WITH CHECK |  |

### `Matriz permite atualizar campaigns`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, auth.uid(), 'campaigns'::text, 'update'::text)` |
| WITH CHECK | `(has_permission(organization_id, auth.uid(), 'campaigns'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'campaigns'::text, 'delete'::text)))` |

### `Matriz permite inserir campaigns`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_permission(organization_id, auth.uid(), 'campaigns'::text, 'create'::text)` |

### `Members view campaigns`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND pode_ver_registro(visibility, user_id, organization_id))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de campaigns`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'campaigns'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| WITH CHECK |  |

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
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_campaigns_prevent_uid_change | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_campaigns_status_transicao | BEFORE | UPDATE | ROW | enabled | public.campaigns_status_transicao_valida |
| trg_campaigns_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_soft_delete_admin_campaigns | BEFORE | INSERT OR UPDATE | ROW | enabled | public.enforce_soft_delete_admin_only |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

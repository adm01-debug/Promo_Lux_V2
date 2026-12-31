# public.deal_stages

> Etapas do funil da organizacao (nome, cor, ordem e probabilidade) usadas no quadro de negociacoes.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 7 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.deal_lost_reason_stats, public.org_leaderboard, public.sales_goal_progress |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `color` | `text` | não | `'#D4A520'::text` |  |  |
| 5 | `position` | `integer` | não | `0` |  |  |
| 6 | `probability` | `integer` | não | `0` |  |  |
| 7 | `type` | `text` | não | `'open'::text` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deal_stages_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| deal_stages_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| deal_stages_probability_check | CHECK | `CHECK (probability >= 0 AND probability <= 100)` |  |  | sim |
| deal_stages_type_check | CHECK | `CHECK (type = ANY (ARRAY['open'::text, 'won'::text, 'lost'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.deals | deals_stage_id_fkey | stage_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deal_stages_org_nome_uk | btree | organization_id | sim | sim |  | `CREATE UNIQUE INDEX deal_stages_org_nome_uk ON public.deal_stages USING btree (organization_id, lower(btrim(name)))` |
| deal_stages_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deal_stages_pkey ON public.deal_stages USING btree (id)` |
| idx_deal_stages_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_deal_stages_org ON public.deal_stages USING btree (organization_id)` |
| idx_deal_stages_user_pos | btree | user_id, position | não | sim |  | `CREATE INDEX idx_deal_stages_user_pos ON public.deal_stages USING btree (user_id, "position")` |


## Policies (RLS)

### `Admins delete deal_stages`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins manage deal_stages insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Admins manage deal_stages update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Members view deal_stages`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `mfa_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |

### `mfa_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |

### `mfa_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_deal_stages | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_deal_stages_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

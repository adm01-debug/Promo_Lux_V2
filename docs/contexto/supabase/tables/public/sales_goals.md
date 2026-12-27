# public.sales_goals

> Metas e cotas por membro (GAPS-ENTERPRISE:147).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.sales_goal_progress, public.sales_goals_detailed |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  | A-118: autor da meta. Nasce de auth.uid(); nao confundir com owner_id, que e o vendedor cobrado pela meta. |
| 4 | `owner_id` | `uuid` | sim |  |  |  |
| 5 | `period` | `text` | não |  |  |  |
| 6 | `period_start` | `date` | não |  |  |  |
| 7 | `metric` | `text` | não |  |  |  |
| 8 | `target` | `numeric` | não |  |  |  |
| 9 | `created_by` | `uuid` | não | `auth.uid()` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sales_goals_metric_check | CHECK | `CHECK (metric = ANY (ARRAY['won_value'::text, 'won_deals'::text, 'activities'::text, 'new_companies'::text]))` |  |  | sim |
| sales_goals_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| sales_goals_period_check | CHECK | `CHECK (period = ANY (ARRAY['month'::text, 'quarter'::text, 'year'::text]))` |  |  | sim |
| sales_goals_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| sales_goals_target_check | CHECK | `CHECK (target >= 0::numeric)` |  |  | sim |
| sales_goals_unique_scope | UNIQUE | `UNIQUE (organization_id, owner_id, period, period_start, metric)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sales_goals_org_period | btree | organization_id, period_start | não | sim |  | `CREATE INDEX idx_sales_goals_org_period ON public.sales_goals USING btree (organization_id, period_start DESC)` |
| idx_sales_goals_owner | btree | organization_id, owner_id, period_start | não | sim |  | `CREATE INDEX idx_sales_goals_owner ON public.sales_goals USING btree (organization_id, owner_id, period_start DESC)` |
| sales_goals_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sales_goals_pkey ON public.sales_goals USING btree (id)` |
| sales_goals_unique_scope | btree | organization_id, owner_id, period, period_start, metric | sim | sim |  | `CREATE UNIQUE INDEX sales_goals_unique_scope ON public.sales_goals USING btree (organization_id, owner_id, period, period_start, metric)` |


## Policies (RLS)

### `Admins delete goals`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view goals`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert goals`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update goals`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_sales_goals | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_sales_goals_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

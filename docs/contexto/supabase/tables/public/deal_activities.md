# public.deal_activities

> Historico de interacoes de uma negociacao (ligacao, reuniao, nota), em ordem de tempo.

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
| usada por views | public.org_leaderboard, public.sales_goal_progress |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `deal_id` | `uuid` | não |  |  |  |
| 4 | `type` | `text` | não | `'note'::text` |  |  |
| 5 | `title` | `text` | não |  |  |  |
| 6 | `content` | `text` | sim |  |  |  |
| 7 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deal_activities_deal_id_fkey | FOREIGN KEY | `FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_activities_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| deal_activities_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| deal_activities_type_check | CHECK | `CHECK (type = ANY (ARRAY['note'::text, 'call'::text, 'email'::text, 'meeting'::text, 'stage_change'::text, 'system'::text, 'linkedin'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deal_activities_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deal_activities_pkey ON public.deal_activities USING btree (id)` |
| idx_deal_activities_deal | btree | deal_id, created_at | não | sim |  | `CREATE INDEX idx_deal_activities_deal ON public.deal_activities USING btree (deal_id, created_at DESC)` |
| idx_deal_activities_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_deal_activities_org ON public.deal_activities USING btree (organization_id)` |


## Policies (RLS)

### `Admins delete deal_activities`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view deal_activities`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (EXISTS ( SELECT 1    FROM deals d   WHERE ((d.id = deal_activities.deal_id) AND (d.deleted_at IS NULL) AND deal_visivel(d.company_id, d.user_id, d.organization_id)))))` |
| WITH CHECK |  |

### `SDR+ insert deal_activities`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update deal_activities`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

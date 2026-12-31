# public.dashboard_layouts

> Arranjo de widgets que cada pessoa salvou para um painel.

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
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  | Opcional (E022): a tela ainda grava layout sem empresa ativa. |
| 4 | `dashboard_key` | `text` | não | `'default'::text` |  |  |
| 5 | `widgets` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| dashboard_layouts_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| dashboard_layouts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| dashboard_layouts_user_id_organization_id_dashboard_key_key | UNIQUE | `UNIQUE (user_id, organization_id, dashboard_key)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| dashboard_layouts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX dashboard_layouts_pkey ON public.dashboard_layouts USING btree (id)` |
| dashboard_layouts_user_id_organization_id_dashboard_key_key | btree | user_id, organization_id, dashboard_key | sim | sim |  | `CREATE UNIQUE INDEX dashboard_layouts_user_id_organization_id_dashboard_key_key ON public.dashboard_layouts USING btree (user_id, organization_id, dashboard_key)` |
| idx_dashboard_layouts_organization_id | btree | organization_id | não | sim |  | `CREATE INDEX idx_dashboard_layouts_organization_id ON public.dashboard_layouts USING btree (organization_id)` |
| idx_dashboard_layouts_user | btree | user_id, dashboard_key | não | sim |  | `CREATE INDEX idx_dashboard_layouts_user ON public.dashboard_layouts USING btree (user_id, dashboard_key)` |


## Policies (RLS)

### `Service manage dashboard_layouts`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users delete own dashboard_layouts`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |

### `Users insert own dashboard_layouts`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((user_id = auth.uid()) AND ((organization_id IS NULL) OR is_org_member(organization_id, auth.uid())))` |

### `Users update own dashboard_layouts`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK | `((user_id = auth.uid()) AND ((organization_id IS NULL) OR is_org_member(organization_id, auth.uid())))` |

### `Users view own dashboard_layouts`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_dashboard_layouts | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_dashboard_layouts_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

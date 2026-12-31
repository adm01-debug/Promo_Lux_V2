# public.role_permissions

> Matriz de permissoes por papel e recurso (ver, criar, alterar, excluir, gerenciar). O menu, a tela e o banco leem daqui.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `role` | `app_role` | não |  |  |  |
| 4 | `resource` | `text` | não |  |  |  |
| 5 | `can_view` | `boolean` | não | `true` |  |  |
| 6 | `can_create` | `boolean` | não | `false` |  |  |
| 7 | `can_update` | `boolean` | não | `false` |  |  |
| 8 | `can_delete` | `boolean` | não | `false` |  |  |
| 9 | `can_manage` | `boolean` | não | `false` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| role_permissions_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| role_permissions_organization_id_role_resource_key | UNIQUE | `UNIQUE (organization_id, role, resource)` |  |  | sim |
| role_permissions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_role_permissions_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_role_permissions_org ON public.role_permissions USING btree (organization_id)` |
| role_permissions_organization_id_role_resource_key | btree | organization_id, role, resource | sim | sim |  | `CREATE UNIQUE INDEX role_permissions_organization_id_role_resource_key ON public.role_permissions USING btree (organization_id, role, resource)` |
| role_permissions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX role_permissions_pkey ON public.role_permissions USING btree (id)` |


## Policies (RLS)

### `Admins delete role_permissions`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |

### `Admins insert role_permissions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Admins update role_permissions`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Members view role_permissions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service manage role_permissions`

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
| trg_audit_role_permissions | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_role_permissions_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

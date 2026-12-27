# public.ipc_config

> Configuracao do calculo do IPC (perfil de cliente ideal): criterios e pesos. So uma pode estar ativa por organizacao.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 8 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `name` | `text` | não | `'default'::text` |  |  |
| 3 | `criteria` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 4 | `is_active` | `boolean` | sim | `true` |  |  |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 8 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| ipc_config_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| ipc_config_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| ipc_config_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_ipc_config_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_ipc_config_org ON public.ipc_config USING btree (organization_id)` |
| idx_ipc_config_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_ipc_config_user_id ON public.ipc_config USING btree (user_id)` |
| ipc_config_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX ipc_config_pkey ON public.ipc_config USING btree (id)` |
| ipc_config_um_ativo_por_org | btree | organization_id | sim | sim | `is_active` | `CREATE UNIQUE INDEX ipc_config_um_ativo_por_org ON public.ipc_config USING btree (organization_id) WHERE is_active` |


## Policies (RLS)

### `Admins delete ipc_config`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins manage ipc_config insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Admins manage ipc_config update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Members view ipc_config`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service can manage ipc_config`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users can delete own ipc_config`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |

### `Users can manage org ipc_config`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = ANY (ARRAY['admin'::app_role, 'sdr'::app_role])))))` |
| WITH CHECK | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = ANY (ARRAY['admin'::app_role, 'sdr'::app_role])))))` |

### `Users can view org ipc_config`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_ipc_config | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_ipc_config_unico_ativo | BEFORE | INSERT OR UPDATE | ROW | enabled | public.ipc_config_unico_ativo |
| trg_ipc_config_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_prevent_user_id_change_ipc_config | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

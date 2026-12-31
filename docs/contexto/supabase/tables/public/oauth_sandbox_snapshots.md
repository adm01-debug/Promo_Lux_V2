# public.oauth_sandbox_snapshots

> Teste de configuracao OAuth de um provedor: escopos, URL de retorno e avisos encontrados, sem tocar na configuracao real.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 9 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `label` | `text` | não |  |  |  |
| 5 | `provider` | `text` | não |  |  |  |
| 6 | `scope_type` | `text` | não |  |  |  |
| 7 | `redirect_uri` | `text` | não |  |  |  |
| 8 | `redirect_uri_normalized` | `text` | não |  |  |  |
| 9 | `scopes` | `text[]` | não | `'{}'::text[]` |  |  |
| 10 | `client_id_configured` | `boolean` | não |  |  |  |
| 11 | `client_secret_configured` | `boolean` | não |  |  |  |
| 12 | `warnings` | `text[]` | não | `'{}'::text[]` |  |  |
| 13 | `auth_url_preview` | `text` | sim |  |  |  |
| 14 | `notes` | `text` | sim |  |  |  |
| 15 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| oauth_sandbox_snapshots_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| oauth_sandbox_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| oauth_sandbox_snapshots_provider_check | CHECK | `CHECK (provider = ANY (ARRAY['gmail'::text, 'outlook'::text]))` |  |  | sim |
| oauth_sandbox_snapshots_scope_type_check | CHECK | `CHECK (scope_type = ANY (ARRAY['user'::text, 'organization'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_oauth_snapshots_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_oauth_snapshots_org_created ON public.oauth_sandbox_snapshots USING btree (organization_id, created_at DESC)` |
| idx_oauth_snapshots_provider | btree | organization_id, provider, created_at | não | sim |  | `CREATE INDEX idx_oauth_snapshots_provider ON public.oauth_sandbox_snapshots USING btree (organization_id, provider, created_at DESC)` |
| oauth_sandbox_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX oauth_sandbox_snapshots_pkey ON public.oauth_sandbox_snapshots USING btree (id)` |


## Policies (RLS)

### `Admins delete oauth snapshots`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins insert oauth snapshots`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (user_id = auth.uid()))` |

### `Admins update oauth snapshots`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Members view oauth snapshots`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Users can manage org oauth_snapshots`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = 'admin'::app_role))))` |
| WITH CHECK | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE ((organization_members.user_id = auth.uid()) AND (organization_members.role = 'admin'::app_role))))` |

### `Users can view org oauth_snapshots`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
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

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

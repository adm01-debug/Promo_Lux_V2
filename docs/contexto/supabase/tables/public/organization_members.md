# public.organization_members

> Vinculo de uma pessoa com uma organizacao e o papel dela (admin, manager, sdr, viewer). E a tabela que todas as politicas de acesso consultam.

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
| usada por views | public.org_leaderboard |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `role` | `app_role` | não | `'viewer'::app_role` |  |  |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `deleted_at` | `timestamp with time zone` | sim |  |  | Soft delete: preenchido ao remover membro. NULL = ativo. |
| 7 | `scim_external_id` | `text` | sim |  |  | ID externo do usuario no IdP (Okta, Azure AD, etc.) — preenchido pelo SCIM endpoint |
| 8 | `scim_active` | `boolean` | não | `true` |  | Status de provisionamento SCIM; false = usuario desprovisionado pelo IdP. Vinculo inativo deixa de passar em is_org_member/has_org_role (exceto o dono da organizacao). |
| 9 | `last_known_ip` | `text` | sim |  |  | Ultimo IP visto para este vinculo. Dado pessoal: `authenticated` nao tem SELECT nesta coluna (A-159). Leitura pelo proprio usuario via `get_my_ip_status`; pelo admin via `org_member_last_ips`. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| organization_members_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| organization_members_organization_id_user_id_key | UNIQUE | `UNIQUE (organization_id, user_id)` |  |  | sim |
| organization_members_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| organization_members_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_org_members_active | btree | organization_id, user_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_org_members_active ON public.organization_members USING btree (organization_id, user_id) WHERE (deleted_at IS NULL)` |
| idx_org_members_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_org_members_org ON public.organization_members USING btree (organization_id)` |
| idx_org_members_scim_id | btree | organization_id, scim_external_id | sim | sim | `(scim_external_id IS NOT NULL)` | `CREATE UNIQUE INDEX idx_org_members_scim_id ON public.organization_members USING btree (organization_id, scim_external_id) WHERE (scim_external_id IS NOT NULL)` |
| idx_org_members_user | btree | user_id | não | sim |  | `CREATE INDEX idx_org_members_user ON public.organization_members USING btree (user_id)` |
| organization_members_organization_id_user_id_key | btree | organization_id, user_id | sim | sim |  | `CREATE UNIQUE INDEX organization_members_organization_id_user_id_key ON public.organization_members USING btree (organization_id, user_id)` |
| organization_members_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX organization_members_pkey ON public.organization_members USING btree (id)` |


## Policies (RLS)

### `Admins can add members`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Admins can remove members or self leave`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio()) OR (user_id = auth.uid()))` |
| WITH CHECK |  |

### `Admins can update members`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Members can view co-members`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_organization_members | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, UPDATE |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |


Grants por coluna:

| coluna | role | privilégios |
|---|---|---|
| created_at | authenticated | SELECT |
| deleted_at | authenticated | SELECT |
| id | authenticated | SELECT |
| organization_id | authenticated | SELECT |
| role | authenticated | SELECT |
| scim_active | authenticated | SELECT |
| scim_external_id | authenticated | SELECT |
| user_id | authenticated | SELECT |

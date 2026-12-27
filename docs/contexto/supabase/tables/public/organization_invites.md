# public.organization_invites

> Convites para entrar na organizacao: token de uso unico, papel oferecido, validade e se foi aceito ou revogado.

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


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `token` | `text` | não | `encode(gen_random_bytes(24), 'hex'::text)` |  |  |
| 4 | `role` | `app_role` | não | `'viewer'::app_role` |  |  |
| 5 | `created_by` | `uuid` | não |  |  |  |
| 6 | `accepted_by` | `uuid` | sim |  |  |  |
| 7 | `accepted_at` | `timestamp with time zone` | sim |  |  |  |
| 8 | `expires_at` | `timestamp with time zone` | não | `(now() + '7 days'::interval)` |  |  |
| 9 | `revoked` | `boolean` | não | `false` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `email` | `text` | sim |  |  | E-mail para quem o convite foi emitido. accept_org_invite so aceita se bater com o e-mail da conta que esta aceitando (A-005). Nulo = convite de legado, que nao e mais aceito. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| organization_invites_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| organization_invites_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| organization_invites_token_key | UNIQUE | `UNIQUE (token)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_invites_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_invites_org ON public.organization_invites USING btree (organization_id)` |
| organization_invites_email_idx | btree |  | não | sim | `(email IS NOT NULL)` | `CREATE INDEX organization_invites_email_idx ON public.organization_invites USING btree (lower(btrim(email))) WHERE (email IS NOT NULL)` |
| organization_invites_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX organization_invites_pkey ON public.organization_invites USING btree (id)` |
| organization_invites_token_key | btree | token | sim | sim |  | `CREATE UNIQUE INDEX organization_invites_token_key ON public.organization_invites USING btree (token)` |


## Policies (RLS)

### `Admin cria convite com e-mail do convidado`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (created_by = auth.uid()) AND (email IS NOT NULL) AND (btrim(email) <> ''::text) AND (btrim(email) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text) AND aal2_quando_mfa_obrigatorio())` |

### `Admin da organizacao ve os convites`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins can delete invites`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |

### `Admins can revoke invites`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_organization_invites | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_organization_invites_normaliza_email | BEFORE | INSERT OR UPDATE | ROW | enabled | public.normaliza_email_do_convite |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

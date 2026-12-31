# public.pii_redaction_rules

> Quais categorias de dado pessoal devem ser mascaradas ou removidas, por organizacao.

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
| 3 | `category` | `text` | não |  |  |  |
| 4 | `action` | `text` | não | `'mask'::text` |  |  |
| 5 | `enabled` | `boolean` | não | `true` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pii_redaction_rules_action_chk | CHECK | `CHECK (action = ANY (ARRAY['mask'::text, 'hash'::text, 'redact'::text]))` |  |  | sim |
| pii_redaction_rules_category_chk | CHECK | `CHECK (category = ANY (ARRAY['email'::text, 'phone'::text, 'cpf'::text, 'cnpj'::text, 'credit_card'::text, 'secret'::text]))` |  |  | sim |
| pii_redaction_rules_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| pii_redaction_rules_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| pii_redaction_rules_unique | UNIQUE | `UNIQUE (organization_id, category)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_pii_rules_org | btree | organization_id, enabled | não | sim |  | `CREATE INDEX idx_pii_rules_org ON public.pii_redaction_rules USING btree (organization_id, enabled)` |
| pii_redaction_rules_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX pii_redaction_rules_pkey ON public.pii_redaction_rules USING btree (id)` |
| pii_redaction_rules_unique | btree | organization_id, category | sim | sim |  | `CREATE UNIQUE INDEX pii_redaction_rules_unique ON public.pii_redaction_rules USING btree (organization_id, category)` |


## Policies (RLS)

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

### `pii_rules_write_admin`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_pii_redaction_rules | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |

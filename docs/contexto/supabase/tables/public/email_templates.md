# public.email_templates

> Modelo de e-mail reutilizavel (assunto, corpo, variaveis, sequencia) com contagem de uso e versao.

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
| usada por views | public.email_template_stats |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `name` | `text` | não |  |  |  |
| 5 | `description` | `text` | sim |  |  |  |
| 6 | `category` | `text` | não | `'geral'::text` |  |  |
| 7 | `subject` | `text` | sim |  |  |  |
| 8 | `body` | `text` | sim |  |  |  |
| 9 | `sequence` | `jsonb` | sim |  |  |  |
| 10 | `variables` | `text[]` | não | `'{}'::text[]` |  |  |
| 11 | `tags` | `text[]` | não | `'{}'::text[]` |  |  |
| 12 | `usage_count` | `integer` | não | `0` |  |  |
| 13 | `last_used_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `version` | `integer` | não | `1` |  |  |
| 15 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 16 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| email_templates_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| email_templates_organization_id_name_key | UNIQUE | `UNIQUE (organization_id, name)` |  |  | sim |
| email_templates_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| email_templates_organization_id_name_key | btree | organization_id, name | sim | sim |  | `CREATE UNIQUE INDEX email_templates_organization_id_name_key ON public.email_templates USING btree (organization_id, name)` |
| email_templates_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX email_templates_pkey ON public.email_templates USING btree (id)` |
| idx_email_templates_org | btree | organization_id, updated_at | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_email_templates_org ON public.email_templates USING btree (organization_id, updated_at DESC) WHERE (deleted_at IS NULL)` |


## Policies (RLS)

### `Admins delete email_templates`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members insert email_templates`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members update email_templates`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members view email_templates`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Service manage email_templates`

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
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_email_templates | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_email_templates_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

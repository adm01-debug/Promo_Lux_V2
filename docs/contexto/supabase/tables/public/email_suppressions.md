# public.email_suppressions

> Lista de e-mails que nao podem ser abordados (descadastro, retorno invalido, pedido do titular), com motivo e origem.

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
| 3 | `email` | `text` | não |  |  |  |
| 4 | `reason` | `text` | não |  |  |  |
| 5 | `source_campaign_id` | `uuid` | sim |  |  |  |
| 6 | `source_recipient_id` | `uuid` | sim |  |  |  |
| 7 | `notes` | `text` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| email_suppressions_organization_id_email_key | UNIQUE | `UNIQUE (organization_id, email)` |  |  | sim |
| email_suppressions_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| email_suppressions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| email_suppressions_reason_check | CHECK | `CHECK (reason = ANY (ARRAY['unsubscribe'::text, 'bounce'::text, 'complaint'::text, 'manual'::text]))` |  |  | sim |
| email_suppressions_source_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (source_campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| email_suppressions_organization_id_email_key | btree | organization_id, email | sim | sim |  | `CREATE UNIQUE INDEX email_suppressions_organization_id_email_key ON public.email_suppressions USING btree (organization_id, email)` |
| email_suppressions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX email_suppressions_pkey ON public.email_suppressions USING btree (id)` |
| idx_email_suppressions_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_email_suppressions_active ON public.email_suppressions USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_email_suppressions_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_email_suppressions_deleted ON public.email_suppressions USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_email_suppressions_source_campaign | btree | source_campaign_id | não | sim |  | `CREATE INDEX idx_email_suppressions_source_campaign ON public.email_suppressions USING btree (source_campaign_id)` |


## Policies (RLS)

### `Membros podem adicionar supressões manualmente`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Membros podem atualizar supressões da sua organização`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Membros podem remover supressões da sua organização`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Membros veem supressões da sua organização`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de email_suppressions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| normalize_email_suppressions | BEFORE | INSERT OR UPDATE | ROW | enabled | public.normalize_suppression_email |
| trg_audit_email_suppressions | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| update_email_suppressions_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

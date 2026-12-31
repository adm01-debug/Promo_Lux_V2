# public.webhooks

> Webhook cadastrado pelo cliente: URL, segredo de assinatura, eventos assinados e totais de envio.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `url` | `text` | não |  |  |  |
| 5 | `secret` | `text` | não | `encode(gen_random_bytes(24), 'hex'::text)` |  |  |
| 6 | `events` | `text[]` | não | `'{}'::text[]` |  |  |
| 7 | `active` | `boolean` | não | `true` |  |  |
| 8 | `total_sent` | `integer` | não | `0` |  |  |
| 9 | `total_failed` | `integer` | não | `0` |  |  |
| 10 | `last_triggered_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 14 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `contract_version` | `text` | não | `'v1'::text` |  | Forma do corpo enviado ao integrado: v1 (legado) ou v2. Lida por versaoDoWebhook em _shared/contrato-versao.ts; ver docs/contrato-de-entrada.md. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| webhooks_contract_version_check | CHECK | `CHECK (contract_version = ANY (ARRAY['v1'::text, 'v2'::text]))` |  |  | sim |
| webhooks_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| webhooks_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.webhook_deliveries | webhook_deliveries_webhook_id_fkey | webhook_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_webhooks_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_webhooks_active ON public.webhooks USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_webhooks_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_webhooks_deleted ON public.webhooks USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_webhooks_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_webhooks_org ON public.webhooks USING btree (organization_id)` |
| idx_webhooks_user | btree | user_id | não | sim |  | `CREATE INDEX idx_webhooks_user ON public.webhooks USING btree (user_id)` |
| webhooks_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX webhooks_pkey ON public.webhooks USING btree (id)` |


## Policies (RLS)

### `Admins delete webhooks`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |

### `Admins insert webhooks`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Admins update webhooks`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Admins view webhooks`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de webhooks`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `Service manage webhooks`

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
| trg_audit_webhooks | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_webhooks_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

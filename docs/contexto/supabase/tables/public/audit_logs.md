# public.audit_logs

> Trilha de auditoria: quem mudou o que, com o antes e o depois. So insere — nao aceita alteracao nem exclusao.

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
| 2 | `actor_id` | `uuid` | sim |  |  |  |
| 3 | `table_name` | `text` | não |  |  |  |
| 4 | `record_id` | `uuid` | não |  |  |  |
| 5 | `action` | `audit_action` | não |  |  |  |
| 6 | `old_data` | `jsonb` | sim |  |  |  |
| 7 | `new_data` | `jsonb` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `organization_id` | `uuid` | sim |  |  | Excecao legítima da regra "nenhum registro sem empresa dona" (E022/A-024): eventos de login anonimo e de borda podem ocorrer antes do vinculo com a organizacao. |
| 10 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 11 | `trace_id` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| audit_logs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| audit_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| audit_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX audit_logs_pkey ON public.audit_logs USING btree (id)` |
| idx_audit_actor | btree | actor_id, created_at | não | sim |  | `CREATE INDEX idx_audit_actor ON public.audit_logs USING btree (actor_id, created_at DESC)` |
| idx_audit_created | btree | created_at | não | sim |  | `CREATE INDEX idx_audit_created ON public.audit_logs USING btree (created_at DESC)` |
| idx_audit_logs_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_audit_logs_created_brin ON public.audit_logs USING brin (created_at) WITH (pages_per_range='32')` |
| idx_audit_logs_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_audit_logs_org_created ON public.audit_logs USING btree (organization_id, created_at DESC)` |
| idx_audit_org_violations | btree | organization_id, created_at | não | sim | `(table_name = '__org_violation'::text)` | `CREATE INDEX idx_audit_org_violations ON public.audit_logs USING btree (organization_id, created_at DESC) WHERE (table_name = '__org_violation'::text)` |
| idx_audit_record | btree | table_name, record_id, created_at | não | sim |  | `CREATE INDEX idx_audit_record ON public.audit_logs USING btree (table_name, record_id, created_at DESC)` |


## Policies (RLS)

### `Actor view own orgless audit logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NULL) AND (actor_id = ( SELECT auth.uid() AS uid)))` |
| WITH CHECK |  |

### `Admins view audit logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((organization_id IS NOT NULL) AND has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND has_permission(organization_id, ( SELECT auth.uid() AS uid), 'audit_logs'::text, 'view'::text))` |
| WITH CHECK |  |

### `Admins view org audit logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((organization_id IS NOT NULL) AND has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND has_permission(organization_id, ( SELECT auth.uid() AS uid), 'audit_logs'::text, 'view'::text))` |
| WITH CHECK |  |

### `Service can manage audit logs`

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
| audit_logs_append_only | BEFORE | DELETE OR UPDATE | ROW | enabled | public.audit_logs_append_only |
| garante_org_existente_no_log | BEFORE | INSERT | ROW | enabled | public.garante_org_existente_no_log |
| trg_public_api_event_stream_espelhar | AFTER | INSERT | ROW | enabled | public.public_api_event_stream_espelhar |


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

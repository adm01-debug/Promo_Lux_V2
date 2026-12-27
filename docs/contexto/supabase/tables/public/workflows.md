# public.workflows

> Automacao montada no editor: a sequencia de passos, a configuracao e o resumo dos resultados (leads processados e qualificados).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `name` | `text` | não |  |  |  |
| 3 | `description` | `text` | sim |  |  |  |
| 4 | `status` | `workflow_status` | não | `'draft'::workflow_status` |  |  |
| 5 | `steps` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 6 | `config` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 7 | `leads_processed` | `integer` | sim | `0` |  |  |
| 8 | `leads_qualified` | `integer` | sim | `0` |  |  |
| 9 | `success_rate` | `numeric(5,2)` | sim | `0` |  |  |
| 10 | `last_run_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 14 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 15 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| workflows_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| workflows_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| workflows_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.workflow_runs | workflow_runs_workflow_id_fkey | workflow_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_workflows_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_workflows_active ON public.workflows USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_workflows_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_workflows_deleted ON public.workflows USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_workflows_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_workflows_org ON public.workflows USING btree (organization_id)` |
| idx_workflows_status | btree | status | não | sim |  | `CREATE INDEX idx_workflows_status ON public.workflows USING btree (status)` |
| idx_workflows_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_workflows_user_created ON public.workflows USING btree (user_id, created_at DESC)` |
| idx_workflows_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_workflows_user_id ON public.workflows USING btree (user_id)` |
| workflows_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX workflows_pkey ON public.workflows USING btree (id)` |


## Policies (RLS)

### `Matriz permite apagar workflows`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, auth.uid(), 'workflows'::text, 'delete'::text)` |
| WITH CHECK |  |

### `Matriz permite atualizar workflows`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, auth.uid(), 'workflows'::text, 'update'::text)` |
| WITH CHECK | `(has_permission(organization_id, auth.uid(), 'workflows'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'workflows'::text, 'delete'::text)))` |

### `Matriz permite inserir workflows`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_permission(organization_id, auth.uid(), 'workflows'::text, 'create'::text)` |

### `Members view workflows`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de workflows`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'workflows'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| WITH CHECK |  |

### `Service can manage workflows`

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
| audit_workflows | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_prevent_user_id_change_workflows | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_soft_delete_admin_workflows | BEFORE | INSERT OR UPDATE | ROW | enabled | public.enforce_soft_delete_admin_only |
| trg_workflows_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

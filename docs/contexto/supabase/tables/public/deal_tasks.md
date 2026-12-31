# public.deal_tasks

> Tarefa ligada a uma negociacao: titulo, prazo, lembrete, prioridade e conclusao.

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
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `deal_id` | `uuid` | sim |  |  |  |
| 4 | `title` | `text` | não |  |  |  |
| 5 | `description` | `text` | sim |  |  |  |
| 6 | `due_at` | `timestamp with time zone` | sim |  |  |  |
| 7 | `remind_at` | `timestamp with time zone` | sim |  |  |  |
| 8 | `reminded` | `boolean` | não | `false` |  |  |
| 9 | `completed` | `boolean` | não | `false` |  |  |
| 10 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `priority` | `text` | não | `'medium'::text` |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 15 | `assigned_to` | `uuid` | sim |  |  | Membro da organizacao responsavel pela tarefa; nulo = responsavel e o dono (user_id). |
| 16 | `recurrence` | `text` | não | `'none'::text` |  | none \| daily \| weekly \| monthly. Ao concluir, a proxima ocorrencia e criada. |
| 17 | `snoozed_until` | `timestamp with time zone` | sim |  |  | Lembrete silenciado ate este instante. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deal_tasks_assigned_to_fkey | FOREIGN KEY | `FOREIGN KEY (assigned_to) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| deal_tasks_deal_id_fkey | FOREIGN KEY | `FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_tasks_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| deal_tasks_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| deal_tasks_priority_check | CHECK | `CHECK (priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text]))` |  |  | sim |
| deal_tasks_recurrence_check | CHECK | `CHECK (recurrence = ANY (ARRAY['none'::text, 'daily'::text, 'weekly'::text, 'monthly'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.deal_task_calendar_links | deal_task_calendar_links_task_id_fkey | task_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deal_tasks_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deal_tasks_pkey ON public.deal_tasks USING btree (id)` |
| idx_deal_tasks_assigned_to | btree | assigned_to | não | sim |  | `CREATE INDEX idx_deal_tasks_assigned_to ON public.deal_tasks USING btree (assigned_to)` |
| idx_deal_tasks_deal | btree | deal_id | não | sim |  | `CREATE INDEX idx_deal_tasks_deal ON public.deal_tasks USING btree (deal_id)` |
| idx_deal_tasks_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_deal_tasks_org ON public.deal_tasks USING btree (organization_id)` |
| idx_deal_tasks_org_due | btree | organization_id, due_at | não | sim | `((due_at IS NOT NULL) AND (completed = false))` | `CREATE INDEX idx_deal_tasks_org_due ON public.deal_tasks USING btree (organization_id, due_at) WHERE ((due_at IS NOT NULL) AND (completed = false))` |
| idx_deal_tasks_responsavel | btree | organization_id, assigned_to, completed | não | sim |  | `CREATE INDEX idx_deal_tasks_responsavel ON public.deal_tasks USING btree (organization_id, assigned_to, completed)` |
| idx_deal_tasks_user_due | btree | user_id, due_at | não | sim |  | `CREATE INDEX idx_deal_tasks_user_due ON public.deal_tasks USING btree (user_id, due_at)` |


## Policies (RLS)

### `Admins delete deal_tasks`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view deal_tasks`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (EXISTS ( SELECT 1    FROM deals d   WHERE ((d.id = deal_tasks.deal_id) AND (d.deleted_at IS NULL) AND deal_visivel(d.company_id, d.user_id, d.organization_id)))))` |
| WITH CHECK |  |

### `SDR+ insert deal_tasks`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update deal_tasks`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_deal_tasks | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_deal_tasks_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

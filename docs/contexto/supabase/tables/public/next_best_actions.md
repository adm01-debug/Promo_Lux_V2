# public.next_best_actions

> Proxima acao sugerida para um negocio ou contato (canal, prioridade e motivo), com registro de quando foi dispensada.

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
| 3 | `deal_id` | `uuid` | não |  |  |  |
| 4 | `stakeholder_id` | `uuid` | sim |  |  |  |
| 5 | `action_type` | `text` | não |  |  |  |
| 6 | `channel` | `text` | não |  |  |  |
| 7 | `priority` | `integer` | não | `50` |  |  |
| 8 | `reason` | `text` | não |  |  |  |
| 9 | `days_since_contact` | `integer` | sim |  |  |  |
| 10 | `win_probability` | `integer` | sim |  |  |  |
| 11 | `suggested_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `dismissed_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| next_best_actions_channel_check | CHECK | `CHECK (channel = ANY (ARRAY['email'::text, 'phone'::text, 'linkedin'::text, 'in_person'::text]))` |  |  | sim |
| next_best_actions_deal_id_fkey | FOREIGN KEY | `FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| next_best_actions_deal_unique | UNIQUE | `UNIQUE (deal_id)` |  |  | sim |
| next_best_actions_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| next_best_actions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| next_best_actions_priority_check | CHECK | `CHECK (priority >= 0 AND priority <= 100)` |  |  | sim |
| next_best_actions_stakeholder_id_fkey | FOREIGN KEY | `FOREIGN KEY (stakeholder_id) REFERENCES stakeholders(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| next_best_actions_type_check | CHECK | `CHECK (action_type = ANY (ARRAY['follow_up'::text, 'call'::text, 'email'::text, 'linkedin'::text, 'meeting'::text, 'proposal'::text, 'reengage'::text, 'close'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_next_best_actions_org_priority | btree | organization_id, priority, suggested_at | não | sim |  | `CREATE INDEX idx_next_best_actions_org_priority ON public.next_best_actions USING btree (organization_id, priority DESC, suggested_at DESC)` |
| idx_next_best_actions_pending | btree | organization_id | não | sim | `(dismissed_at IS NULL)` | `CREATE INDEX idx_next_best_actions_pending ON public.next_best_actions USING btree (organization_id) WHERE (dismissed_at IS NULL)` |
| idx_next_best_actions_stakeholder_id | btree | stakeholder_id | não | sim |  | `CREATE INDEX idx_next_best_actions_stakeholder_id ON public.next_best_actions USING btree (stakeholder_id)` |
| next_best_actions_deal_unique | btree | deal_id | sim | sim |  | `CREATE UNIQUE INDEX next_best_actions_deal_unique ON public.next_best_actions USING btree (deal_id)` |
| next_best_actions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX next_best_actions_pkey ON public.next_best_actions USING btree (id)` |


## Policies (RLS)

### `Admins delete next_best_actions`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members update next_best_actions`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members upsert next_best_actions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members view next_best_actions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service manage next_best_actions`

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
| trg_next_best_actions_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

# public.org_violation_alerts

> Alertas de organização que passou do limite de violações de isolamento (OrgMismatchError) numa janela de tempo: quantidade, tabelas mais atingidas e resultado do envio pelo webhook security.org_violation_threshold.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `triggered_at` | `timestamp with time zone` | não | `now()` |  |  |
| 4 | `window_minutes` | `integer` | não |  |  |  |
| 5 | `threshold` | `integer` | não |  |  |  |
| 6 | `violation_count` | `integer` | não |  |  |  |
| 7 | `distinct_actors` | `integer` | não | `0` |  |  |
| 8 | `distinct_correlations` | `integer` | não | `0` |  |  |
| 9 | `top_tables` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 10 | `webhook_dispatch` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 11 | `notes` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| org_violation_alerts_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| org_violation_alerts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_org_violation_alerts_org_time | btree | organization_id, triggered_at | não | sim |  | `CREATE INDEX idx_org_violation_alerts_org_time ON public.org_violation_alerts USING btree (organization_id, triggered_at DESC)` |
| org_violation_alerts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX org_violation_alerts_pkey ON public.org_violation_alerts USING btree (id)` |


## Policies (RLS)

### `Admins can view alerts`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_org_violation_alerts | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

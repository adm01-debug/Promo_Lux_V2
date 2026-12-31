# public.scheduled_reports

> Relatorios agendados por usuario. Escrita exige ser membro da organizacao indicada (A-003): o envio roda com service_role e usa organization_id desta linha para somar os numeros.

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
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 4 | `name` | `text` | não |  |  |  |
| 5 | `metric` | `text` | não |  |  |  |
| 6 | `frequency` | `text` | não | `'weekly'::text` |  |  |
| 7 | `day_of_week` | `smallint` | sim |  |  |  |
| 8 | `day_of_month` | `smallint` | sim |  |  |  |
| 9 | `hour_utc` | `smallint` | não | `9` |  |  |
| 10 | `recipients` | `text[]` | não | `'{}'::text[]` |  |  |
| 11 | `filters` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 12 | `active` | `boolean` | não | `true` |  |  |
| 13 | `last_sent_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 16 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scheduled_reports_day_of_month_check | CHECK | `CHECK (day_of_month >= 1 AND day_of_month <= 28)` |  |  | sim |
| scheduled_reports_day_of_week_check | CHECK | `CHECK (day_of_week >= 0 AND day_of_week <= 6)` |  |  | sim |
| scheduled_reports_frequency_check | CHECK | `CHECK (frequency = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text]))` |  |  | sim |
| scheduled_reports_hour_utc_check | CHECK | `CHECK (hour_utc >= 0 AND hour_utc <= 23)` |  |  | sim |
| scheduled_reports_metric_check | CHECK | `CHECK (metric = ANY (ARRAY['conversion'::text, 'enrichment'::text, 'pipeline'::text, 'campaigns'::text]))` |  |  | sim |
| scheduled_reports_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| scheduled_reports_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.scheduled_report_runs | scheduled_report_runs_report_id_fkey | report_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_scheduled_reports_due | btree | hour_utc | não | sim | `((deleted_at IS NULL) AND active)` | `CREATE INDEX idx_scheduled_reports_due ON public.scheduled_reports USING btree (hour_utc) WHERE ((deleted_at IS NULL) AND active)` |
| idx_scheduled_reports_organization_id | btree | organization_id | não | sim |  | `CREATE INDEX idx_scheduled_reports_organization_id ON public.scheduled_reports USING btree (organization_id)` |
| idx_scheduled_reports_user | btree | user_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_scheduled_reports_user ON public.scheduled_reports USING btree (user_id) WHERE (deleted_at IS NULL)` |
| scheduled_reports_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scheduled_reports_pkey ON public.scheduled_reports USING btree (id)` |


## Policies (RLS)

### `Service manage scheduled_reports`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users view own scheduled_reports`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((user_id = auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Usuario agenda relatorio da propria organizacao`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |

### `Usuario edita relatorio da propria organizacao`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((user_id = auth.uid()) AND ((organization_id IS NULL) OR is_org_member(organization_id, auth.uid())))` |
| WITH CHECK | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_scheduled_reports | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_scheduled_reports_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

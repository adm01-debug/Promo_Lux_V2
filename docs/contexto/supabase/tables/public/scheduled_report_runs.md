# public.scheduled_report_runs

> Cada envio de relatorio agendado: periodo coberto, estado, quantos destinatarios e o erro quando falhou.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `report_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `period_start` | `timestamp with time zone` | não |  |  |  |
| 5 | `period_end` | `timestamp with time zone` | não |  |  |  |
| 6 | `status` | `text` | não | `'pending'::text` |  |  |
| 7 | `recipients_count` | `integer` | não | `0` |  |  |
| 8 | `error_message` | `text` | sim |  |  |  |
| 9 | `payload` | `jsonb` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scheduled_report_runs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| scheduled_report_runs_report_id_fkey | FOREIGN KEY | `FOREIGN KEY (report_id) REFERENCES scheduled_reports(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| scheduled_report_runs_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'sent'::text, 'failed'::text, 'skipped'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sched_report_runs_report | btree | report_id, created_at | não | sim |  | `CREATE INDEX idx_sched_report_runs_report ON public.scheduled_report_runs USING btree (report_id, created_at DESC)` |
| scheduled_report_runs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scheduled_report_runs_pkey ON public.scheduled_report_runs USING btree (id)` |
| uq_sched_report_runs_period | btree | report_id, period_start | sim | sim | `(status = ANY (ARRAY['pending'::text, 'sent'::text]))` | `CREATE UNIQUE INDEX uq_sched_report_runs_period ON public.scheduled_report_runs USING btree (report_id, period_start) WHERE (status = ANY (ARRAY['pending'::text, 'sent'::text]))` |


## Policies (RLS)

### `Service manage scheduled_report_runs`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users view own scheduled_report_runs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

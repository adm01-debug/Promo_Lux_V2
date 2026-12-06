# public.qa_reaper_runs

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `ran_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `stale_after_seconds` | `integer` | não |  |  |  |
| 4 | `instagram_requeued` | `integer` | não | `0` |  |  |
| 5 | `instagram_dead` | `integer` | não | `0` |  |  |
| 6 | `scrape_requeued` | `integer` | não | `0` |  |  |
| 7 | `scrape_dead` | `integer` | não | `0` |  |  |
| 8 | `web_requeued` | `integer` | não | `0` |  |  |
| 9 | `web_dead` | `integer` | não | `0` |  |  |
| 10 | `duration_ms` | `integer` | sim |  |  |  |
| 11 | `webhook_requeued` | `integer` | não | `0` |  |  |
| 12 | `webhook_failed` | `integer` | não | `0` |  |  |
| 13 | `cnpj_requeued` | `integer` | não | `0` |  |  |
| 14 | `bitrix_requeued` | `integer` | não | `0` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| qa_reaper_runs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_qa_reaper_runs_ran_at | btree | ran_at | não | sim |  | `CREATE INDEX idx_qa_reaper_runs_ran_at ON public.qa_reaper_runs USING btree (ran_at DESC)` |
| qa_reaper_runs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX qa_reaper_runs_pkey ON public.qa_reaper_runs USING btree (id)` |


## Policies (RLS)

### `qa_reaper_runs_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `qa_reaper_runs_so_admin_le`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), ('admin'::text)::app_role)` |
| WITH CHECK |  |

### `service_role manages reaper runs`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

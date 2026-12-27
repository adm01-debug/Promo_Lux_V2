# public.sla_snapshots

> Foto periodica do cumprimento de prazo por fila: amostra, violacoes e percentis de espera.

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
| 2 | `queue_kind` | `text` | não |  |  |  |
| 3 | `window_hours` | `integer` | não |  |  |  |
| 4 | `sample_size` | `integer` | não | `0` |  |  |
| 5 | `with_sla` | `integer` | não | `0` |  |  |
| 6 | `breaches` | `integer` | não | `0` |  |  |
| 7 | `breach_rate` | `numeric` | não | `0` |  |  |
| 8 | `p50_seconds` | `numeric` | sim |  |  |  |
| 9 | `p95_seconds` | `numeric` | sim |  |  |  |
| 10 | `p99_seconds` | `numeric` | sim |  |  |  |
| 11 | `sla_p50` | `numeric` | sim |  |  |  |
| 12 | `sla_p95` | `numeric` | sim |  |  |  |
| 13 | `captured_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sla_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| sla_snapshots_queue_kind_check | CHECK | `CHECK (queue_kind = ANY (ARRAY['scrape'::text, 'web'::text, 'instagram'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| sla_snapshots_captured_idx | btree | captured_at | não | sim |  | `CREATE INDEX sla_snapshots_captured_idx ON public.sla_snapshots USING btree (captured_at DESC)` |
| sla_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sla_snapshots_pkey ON public.sla_snapshots USING btree (id)` |
| sla_snapshots_queue_captured_idx | btree | queue_kind, captured_at | não | sim |  | `CREATE INDEX sla_snapshots_queue_captured_idx ON public.sla_snapshots USING btree (queue_kind, captured_at DESC)` |


## Policies (RLS)

### `sla_snapshots_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `sla_snapshots_svc`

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
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

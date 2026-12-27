# public.api_latency_snapshots

> Foto periodica do desempenho da API por rota (requisicoes, erros, p50/p95/p99).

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
| 3 | `path` | `text` | não |  |  |  |
| 4 | `requests` | `bigint` | não | `0` |  |  |
| 5 | `errors` | `bigint` | não | `0` |  |  |
| 6 | `error_rate` | `numeric` | não | `0` |  |  |
| 7 | `p50_ms` | `numeric` | não | `0` |  |  |
| 8 | `p95_ms` | `numeric` | não | `0` |  |  |
| 9 | `p99_ms` | `numeric` | não | `0` |  |  |
| 10 | `captured_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| api_latency_snapshots_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| api_latency_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| api_latency_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX api_latency_snapshots_pkey ON public.api_latency_snapshots USING btree (id)` |
| idx_api_latency_snapshots_org_path_time | btree | organization_id, path, captured_at | não | sim |  | `CREATE INDEX idx_api_latency_snapshots_org_path_time ON public.api_latency_snapshots USING btree (organization_id, path, captured_at DESC)` |
| idx_api_latency_snapshots_org_time | btree | organization_id, captured_at | não | sim |  | `CREATE INDEX idx_api_latency_snapshots_org_time ON public.api_latency_snapshots USING btree (organization_id, captured_at DESC)` |


## Policies (RLS)

### `Membros veem snapshots de latência da sua organização`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

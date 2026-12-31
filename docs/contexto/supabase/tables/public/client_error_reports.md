# public.client_error_reports

> Erros nao tratados que o navegador e as funcoes do servidor (origem edge) reportam. Agrupados por fingerprint, com rastreio da requisicao.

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
| 2 | `message` | `text` | não |  |  |  |
| 3 | `stack` | `text` | sim |  |  |  |
| 4 | `origem` | `text` | não |  |  | error \| unhandledrejection \| react \| query (tela) \| edge (funcao do servidor) |
| 5 | `url` | `text` | sim |  |  |  |
| 6 | `user_agent` | `text` | sim |  |  |  |
| 7 | `organization_id` | `uuid` | sim |  |  | Opcional (E022): erro de navegador antes do login ou de usuario sem vinculo. |
| 8 | `actor_id` | `uuid` | sim |  |  |  |
| 9 | `ip` | `text` | sim |  |  |  |
| 10 | `fingerprint` | `text` | sim |  |  |  |
| 11 | `ocorrido_em` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `edge_function` | `text` | sim |  |  | Nome da funcao do servidor que falhou. Preenchido so quando origem = edge. |
| 14 | `trace_id` | `uuid` | sim |  |  | Rastreio da requisicao (traceparent) que chegou na funcao; serve para cruzar com o log estruturado e com api_request_logs. |
| 15 | `codigo_http` | `smallint` | sim |  |  | Codigo HTTP devolvido pela funcao quando o erro foi respondido ao navegador. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| client_error_reports_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| client_error_reports_origem_check | CHECK | `CHECK (origem = ANY (ARRAY['error'::text, 'unhandledrejection'::text, 'react'::text, 'query'::text, 'edge'::text]))` |  |  | sim |
| client_error_reports_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| client_error_reports_fingerprint_idx | btree | fingerprint, ocorrido_em | não | sim |  | `CREATE INDEX client_error_reports_fingerprint_idx ON public.client_error_reports USING btree (fingerprint, ocorrido_em DESC)` |
| client_error_reports_ocorrido_em_idx | btree | ocorrido_em | não | sim |  | `CREATE INDEX client_error_reports_ocorrido_em_idx ON public.client_error_reports USING btree (ocorrido_em DESC)` |
| client_error_reports_organization_id_idx | btree | organization_id, ocorrido_em | não | sim |  | `CREATE INDEX client_error_reports_organization_id_idx ON public.client_error_reports USING btree (organization_id, ocorrido_em DESC)` |
| client_error_reports_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX client_error_reports_pkey ON public.client_error_reports USING btree (id)` |


## Policies (RLS)

### `Servico interno apenas`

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
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

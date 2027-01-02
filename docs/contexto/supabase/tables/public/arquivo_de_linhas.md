# public.arquivo_de_linhas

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
| 1 | `id` | `bigint` | não |  | a |  |
| 2 | `tabela` | `text` | não |  |  |  |
| 3 | `linha` | `jsonb` | não |  |  |  |
| 4 | `arquivado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| arquivo_de_linhas_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| arquivo_de_linhas_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX arquivo_de_linhas_pkey ON public.arquivo_de_linhas USING btree (id)` |
| arquivo_de_linhas_tabela_idx | btree | tabela, arquivado_em | não | sim |  | `CREATE INDEX arquivo_de_linhas_tabela_idx ON public.arquivo_de_linhas USING btree (tabela, arquivado_em)` |


## Policies (RLS)

### `arquivo_de_linhas_leitura_servico`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | SELECT |

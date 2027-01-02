# public.arquivo_de_comandos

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
| 1 | `comando_md5` | `text` | não |  |  |  |
| 2 | `comando` | `text` | não |  |  |  |
| 3 | `arquivado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| arquivo_de_comandos_pkey | PRIMARY KEY | `PRIMARY KEY (comando_md5)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| arquivo_de_comandos_pkey | btree | comando_md5 | sim | sim |  | `CREATE UNIQUE INDEX arquivo_de_comandos_pkey ON public.arquivo_de_comandos USING btree (comando_md5)` |


## Policies (RLS)

### `arquivo_de_comandos_leitura_servico`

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

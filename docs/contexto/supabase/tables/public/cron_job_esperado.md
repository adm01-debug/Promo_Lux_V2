# public.cron_job_esperado

> Intervalo esperado de cada rotina agendada, para detectar job que parou de rodar (etapa 292).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `jobname` | `text` | não |  |  |  |
| 2 | `intervalo_minutos` | `integer` | não |  |  |  |
| 3 | `tolerancia_minutos` | `integer` | não | `120` |  |  |
| 4 | `ativo` | `boolean` | não | `true` |  |  |
| 5 | `criado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cron_job_esperado_intervalo_minutos_check | CHECK | `CHECK (intervalo_minutos > 0)` |  |  | sim |
| cron_job_esperado_pkey | PRIMARY KEY | `PRIMARY KEY (jobname)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cron_job_esperado_pkey | btree | jobname | sim | sim |  | `CREATE UNIQUE INDEX cron_job_esperado_pkey ON public.cron_job_esperado USING btree (jobname)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | SELECT |

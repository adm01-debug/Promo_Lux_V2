# public.plans

> Catalogo de planos comerciais. Hoje so o teto de API por hora e aplicado.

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
| 2 | `slug` | `text` | não |  |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `api_rate_limit_per_hour` | `integer` | não |  |  | Requisicoes por hora somando todas as chaves da organizacao. |
| 5 | `ordem` | `integer` | não | `0` |  |  |
| 6 | `ativo` | `boolean` | não | `true` |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| plans_api_rate_limit_per_hour_check | CHECK | `CHECK (api_rate_limit_per_hour > 0)` |  |  | sim |
| plans_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| plans_slug_key | UNIQUE | `UNIQUE (slug)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.organizations | organizations_plan_id_fkey | plan_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| plans_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX plans_pkey ON public.plans USING btree (id)` |
| plans_slug_key | btree | slug | sim | sim |  | `CREATE UNIQUE INDEX plans_slug_key ON public.plans USING btree (slug)` |


## Policies (RLS)

### `plans_select_authenticated`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |

### `service_role_full_plans`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_plans_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

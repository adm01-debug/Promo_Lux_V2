# public.places_api_usage

> Consumo mensal da API de Places por faixa de preco e o custo estimado em dolar.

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
| 3 | `month` | `date` | não |  |  |  |
| 4 | `calls_essentials` | `integer` | não | `0` |  |  |
| 5 | `calls_pro` | `integer` | não | `0` |  |  |
| 6 | `calls_enterprise` | `integer` | não | `0` |  |  |
| 7 | `estimated_cost_usd` | `numeric(10,4)` | não | `0` |  |  |
| 8 | `last_call_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| places_api_usage_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| places_api_usage_organization_id_month_key | UNIQUE | `UNIQUE (organization_id, month)` |  |  | sim |
| places_api_usage_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| places_api_usage_org_month_idx | btree | organization_id, month | não | sim |  | `CREATE INDEX places_api_usage_org_month_idx ON public.places_api_usage USING btree (organization_id, month DESC)` |
| places_api_usage_organization_id_month_key | btree | organization_id, month | sim | sim |  | `CREATE UNIQUE INDEX places_api_usage_organization_id_month_key ON public.places_api_usage USING btree (organization_id, month)` |
| places_api_usage_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX places_api_usage_pkey ON public.places_api_usage USING btree (id)` |


## Policies (RLS)

### `Members can read org places usage`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_places_api_usage_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.org_credit_budgets

> Etapa 151: teto mensal de credito pago por organizacao e provedor. Sem linha = sem teto.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `provider` | `text` | não |  |  |  |
| 4 | `monthly_credit_limit` | `integer` | não |  |  |  |
| 5 | `updated_by` | `uuid` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| org_credit_budgets_limit_chk | CHECK | `CHECK (monthly_credit_limit >= 0)` |  |  | sim |
| org_credit_budgets_org_provider_key | UNIQUE | `UNIQUE (organization_id, provider)` |  |  | sim |
| org_credit_budgets_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| org_credit_budgets_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| org_credit_budgets_provider_chk | CHECK | `CHECK (provider = 'lusha'::text)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| org_credit_budgets_org_provider_key | btree | organization_id, provider | sim | sim |  | `CREATE UNIQUE INDEX org_credit_budgets_org_provider_key ON public.org_credit_budgets USING btree (organization_id, provider)` |
| org_credit_budgets_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX org_credit_budgets_pkey ON public.org_credit_budgets USING btree (id)` |


## Policies (RLS)

### `org_credit_budgets_select_admin`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `org_credit_budgets_service_role`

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
| trg_audit_org_credit_budgets | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_org_credit_budgets_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

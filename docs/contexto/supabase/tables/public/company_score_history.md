# public.company_score_history

> Etapa 098: uma linha por mudanca de ipc_score, para auditar e desfazer recalculo.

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
| 3 | `company_id` | `uuid` | não |  |  |  |
| 4 | `score_anterior` | `integer` | sim |  |  |  |
| 5 | `score_novo` | `integer` | não |  |  |  |
| 6 | `origem` | `text` | não | `'recalculo'::text` |  | recalculo (acao recalculate-scores), workflow (run do motor) ou manual. |
| 7 | `actor_id` | `uuid` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| company_score_history_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| company_score_history_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| company_score_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| company_score_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX company_score_history_pkey ON public.company_score_history USING btree (id)` |
| idx_company_score_history_company | btree | company_id, created_at | não | sim |  | `CREATE INDEX idx_company_score_history_company ON public.company_score_history USING btree (company_id, created_at DESC)` |
| idx_company_score_history_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_company_score_history_org ON public.company_score_history USING btree (organization_id, created_at DESC)` |


## Policies (RLS)

### `Membros veem historico de nota da propria org`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'viewer'::app_role))` |
| WITH CHECK |  |

### `Service role grava historico de nota`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | service_role |
| USING |  |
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

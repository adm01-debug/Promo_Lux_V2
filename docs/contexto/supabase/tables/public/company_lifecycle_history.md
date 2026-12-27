# public.company_lifecycle_history

> Uma linha por mudanca de estagio de ciclo de vida da empresa. Serve de funil e de trilha de auditoria.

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
| 3 | `company_id` | `uuid` | não |  |  |  |
| 4 | `from_stage` | `text` | sim |  |  |  |
| 5 | `to_stage` | `text` | não |  |  |  |
| 6 | `reason` | `text` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| company_lifecycle_history_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| company_lifecycle_history_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| company_lifecycle_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| company_lifecycle_history_to_check | CHECK | `CHECK (to_stage = ANY (ARRAY['lead'::text, 'mql'::text, 'sql'::text, 'oportunidade'::text, 'cliente'::text, 'churn'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| company_lifecycle_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX company_lifecycle_history_pkey ON public.company_lifecycle_history USING btree (id)` |
| idx_lifecycle_history_empresa | btree | company_id, created_at | não | sim |  | `CREATE INDEX idx_lifecycle_history_empresa ON public.company_lifecycle_history USING btree (company_id, created_at DESC)` |
| idx_lifecycle_history_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_lifecycle_history_org ON public.company_lifecycle_history USING btree (organization_id, created_at DESC)` |


## Policies (RLS)

### `Membros leem historico de ciclo de vida`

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
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

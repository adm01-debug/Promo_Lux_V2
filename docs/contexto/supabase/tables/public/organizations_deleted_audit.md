# public.organizations_deleted_audit

> R1.7: recorte da auditoria de um workspace excluido por excluir_workspace(). audit_logs e append-only e e expurgada para a FK nao travar o DELETE; este arquivo e a trilha que sobra. Leitura apenas por service_role (governanca).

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `organization_name` | `text` | não |  |  |  |
| 4 | `organization_slug` | `text` | sim |  |  |  |
| 5 | `owner_id` | `uuid` | sim |  |  |  |
| 6 | `audit_logs` | `jsonb` | não | `'[]'::jsonb` |  |  |
| 7 | `total_audit_logs` | `integer` | não | `0` |  |  |
| 8 | `deleted_by` | `uuid` | sim |  |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| organizations_deleted_audit_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| organizations_deleted_audit_org_idx | btree | organization_id | não | sim |  | `CREATE INDEX organizations_deleted_audit_org_idx ON public.organizations_deleted_audit USING btree (organization_id)` |
| organizations_deleted_audit_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX organizations_deleted_audit_pkey ON public.organizations_deleted_audit USING btree (id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

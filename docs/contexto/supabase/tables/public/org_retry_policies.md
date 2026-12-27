# public.org_retry_policies

> Politica de retentativa em vigor na organizacao e de qual sugestao ela veio.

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
| 1 | `organization_id` | `uuid` | não |  |  |  |
| 2 | `policy` | `jsonb` | não |  |  |  |
| 3 | `source_advisory_id` | `uuid` | sim |  |  |  |
| 4 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 5 | `updated_by` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| org_retry_policies_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| org_retry_policies_pkey | PRIMARY KEY | `PRIMARY KEY (organization_id)` |  |  | sim |
| org_retry_policies_source_advisory_id_fkey | FOREIGN KEY | `FOREIGN KEY (source_advisory_id) REFERENCES retry_policy_advisories(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| org_retry_policies_updated_by_fkey | FOREIGN KEY | `FOREIGN KEY (updated_by) REFERENCES auth.users(id)` | NO ACTION | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_org_retry_policies_source_advisory_id | btree | source_advisory_id | não | sim |  | `CREATE INDEX idx_org_retry_policies_source_advisory_id ON public.org_retry_policies USING btree (source_advisory_id)` |
| idx_org_retry_policies_updated_by | btree | updated_by | não | sim |  | `CREATE INDEX idx_org_retry_policies_updated_by ON public.org_retry_policies USING btree (updated_by)` |
| org_retry_policies_pkey | btree | organization_id | sim | sim |  | `CREATE UNIQUE INDEX org_retry_policies_pkey ON public.org_retry_policies USING btree (organization_id)` |


## Policies (RLS)

### `Org members view active policy`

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
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

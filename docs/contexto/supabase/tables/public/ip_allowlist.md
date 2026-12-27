# public.ip_allowlist

> Faixas de IP (CIDR) liberadas para a organizacao quando o bloqueio por IP esta ligado.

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
| 3 | `cidr` | `text` | não |  |  |  |
| 4 | `label` | `text` | sim |  |  |  |
| 5 | `created_by` | `uuid` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| ip_allowlist_cidr_format | CHECK | `CHECK (cidr ~ '^((25[0-5]\|2[0-4][0-9]\|1[0-9]{2}\|[1-9]?[0-9])\.){3}(25[0-5]\|2[0-4][0-9]\|1[0-9]{2}\|[1-9]?[0-9])(/(3[0-2]\|[12]?[0-9]))?$'::text OR POSITION((':'::text) IN (cidr)) > 0 AND cidr ~ '^[0-9a-fA-F:]+(/[0-9]{1,3})?$'::text)` |  |  | sim |
| ip_allowlist_cidr_inet | CHECK | `CHECK (cidr::inet IS NOT NULL) NOT VALID` |  |  | não |
| ip_allowlist_org_cidr_key | UNIQUE | `UNIQUE (organization_id, cidr)` |  |  | sim |
| ip_allowlist_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| ip_allowlist_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| ip_allowlist_org_cidr_key | btree | organization_id, cidr | sim | sim |  | `CREATE UNIQUE INDEX ip_allowlist_org_cidr_key ON public.ip_allowlist USING btree (organization_id, cidr)` |
| ip_allowlist_org_idx | btree | organization_id | não | sim |  | `CREATE INDEX ip_allowlist_org_idx ON public.ip_allowlist USING btree (organization_id)` |
| ip_allowlist_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX ip_allowlist_pkey ON public.ip_allowlist USING btree (id)` |


## Policies (RLS)

### `Admins manage ip allowlist`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_ip_allowlist | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

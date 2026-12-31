# public.data_subject_requests

> Pedido de titular de dados (acesso, portabilidade ou exclusao) com prazo legal, estado e quem atendeu.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `request_type` | `text` | não |  |  |  |
| 4 | `subject_email` | `text` | não |  |  |  |
| 5 | `subject_name` | `text` | sim |  |  |  |
| 6 | `subject_user_id` | `uuid` | sim |  |  |  |
| 7 | `status` | `text` | não | `'pending'::text` |  |  |
| 8 | `requested_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `due_at` | `timestamp with time zone` | não |  |  |  |
| 10 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `handled_by` | `uuid` | sim |  |  |  |
| 12 | `legal_basis` | `text` | sim |  |  |  |
| 13 | `notes` | `text` | sim |  |  |  |
| 14 | `rejection_reason` | `text` | sim |  |  |  |
| 15 | `result_summary` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 16 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 18 | `subject_handles` | `text[]` | sim |  |  |  |
| 19 | `subject_urls` | `text[]` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| data_subject_requests_email_chk | CHECK | `CHECK (POSITION(('@'::text) IN (subject_email)) > 1)` |  |  | sim |
| data_subject_requests_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| data_subject_requests_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| data_subject_requests_status_chk | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'completed'::text, 'rejected'::text]))` |  |  | sim |
| data_subject_requests_type_chk | CHECK | `CHECK (request_type = ANY (ARRAY['access'::text, 'portability'::text, 'erasure'::text, 'rectification'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| data_subject_requests_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX data_subject_requests_pkey ON public.data_subject_requests USING btree (id)` |
| idx_dsr_org_status | btree | organization_id, status, due_at | não | sim |  | `CREATE INDEX idx_dsr_org_status ON public.data_subject_requests USING btree (organization_id, status, due_at)` |
| idx_dsr_subject | btree | organization_id | não | sim |  | `CREATE INDEX idx_dsr_subject ON public.data_subject_requests USING btree (organization_id, lower(subject_email))` |


## Policies (RLS)

### `dsr_insert_admin`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `dsr_select_admin`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `dsr_update_admin`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `mfa_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |

### `mfa_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |

### `mfa_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_data_subject_requests | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |

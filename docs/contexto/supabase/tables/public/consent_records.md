# public.consent_records

> Log append-only de consentimento por titular e finalidade (H16 / LGPD art. 8º). Estado vigente = evento mais recente; ver view consentimento_atual.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.consentimento_atual |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `subject_email` | `text` | não |  |  |  |
| 4 | `finalidade` | `text` | não |  |  |  |
| 5 | `status` | `text` | não |  |  |  |
| 6 | `base_legal` | `text` | não |  |  |  |
| 7 | `origem` | `text` | não |  |  |  |
| 8 | `evidencia` | `text` | sim |  |  | De onde veio o consentimento: URL do formulário, id da importação, texto aceito. É a prova exigida pelo art. 8º §1º. |
| 9 | `company_id` | `uuid` | sim |  |  |  |
| 10 | `stakeholder_id` | `uuid` | sim |  |  |  |
| 11 | `created_by` | `uuid` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| consent_records_base_legal_check | CHECK | `CHECK (base_legal = ANY (ARRAY['consentimento'::text, 'legitimo_interesse'::text, 'execucao_contrato'::text, 'obrigacao_legal'::text]))` |  |  | sim |
| consent_records_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| consent_records_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| consent_records_finalidade_check | CHECK | `CHECK (finalidade = ANY (ARRAY['marketing_email'::text, 'marketing_whatsapp'::text, 'marketing_sms'::text, 'enriquecimento'::text, 'analytics'::text, 'compartilhamento_terceiros'::text]))` |  |  | sim |
| consent_records_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| consent_records_origem_check | CHECK | `CHECK (origem = ANY (ARRAY['formulario'::text, 'importacao'::text, 'api'::text, 'manual'::text, 'descadastro'::text, 'contrato'::text]))` |  |  | sim |
| consent_records_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| consent_records_stakeholder_id_fkey | FOREIGN KEY | `FOREIGN KEY (stakeholder_id) REFERENCES stakeholders(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| consent_records_status_check | CHECK | `CHECK (status = ANY (ARRAY['concedido'::text, 'revogado'::text]))` |  |  | sim |
| consent_records_subject_nao_vazio | CHECK | `CHECK (length(btrim(subject_email)) > 2)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| consent_records_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX consent_records_pkey ON public.consent_records USING btree (id)` |
| idx_consent_records_created_by | btree | created_by | não | sim |  | `CREATE INDEX idx_consent_records_created_by ON public.consent_records USING btree (created_by)` |
| idx_consent_records_empresa | btree | company_id, created_at | não | sim | `(company_id IS NOT NULL)` | `CREATE INDEX idx_consent_records_empresa ON public.consent_records USING btree (company_id, created_at DESC) WHERE (company_id IS NOT NULL)` |
| idx_consent_records_stakeholder_id | btree | stakeholder_id | não | sim |  | `CREATE INDEX idx_consent_records_stakeholder_id ON public.consent_records USING btree (stakeholder_id)` |
| idx_consent_records_subject | btree | organization_id, finalidade, created_at | não | sim |  | `CREATE INDEX idx_consent_records_subject ON public.consent_records USING btree (organization_id, lower(subject_email), finalidade, created_at DESC)` |


## Policies (RLS)

### `Managers record consent`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'manager'::app_role) AND (created_by = auth.uid()))` |

### `Members view consent records`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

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

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

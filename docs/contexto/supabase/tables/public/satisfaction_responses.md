# public.satisfaction_responses

> Resposta de pesquisa de satisfacao (nota e comentario), com o token de uso unico do convite.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.satisfaction_stats |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `survey_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não |  |  |  |
| 4 | `token` | `text` | não | `encode(gen_random_bytes(24), 'hex'::text)` |  |  |
| 5 | `company_id` | `uuid` | sim |  |  |  |
| 6 | `contact_email` | `text` | sim |  |  |  |
| 7 | `score` | `integer` | sim |  |  |  |
| 8 | `comment` | `text` | sim |  |  |  |
| 9 | `responded_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `expires_at` | `timestamp with time zone` | não | `(now() + '30 days'::interval)` |  | Etapa 162: prazo do link publico /survey/<token>. Depois disso o token e recusado. |
| 12 | `attempts` | `integer` | não | `0` |  | Etapa 162: acessos ja gastos pelo token (leitura + envio). Teto de 30 por token. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| satisfaction_responses_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| satisfaction_responses_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| satisfaction_responses_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| satisfaction_responses_score_check | CHECK | `CHECK (score >= 0 AND score <= 10)` |  |  | sim |
| satisfaction_responses_survey_id_fkey | FOREIGN KEY | `FOREIGN KEY (survey_id) REFERENCES satisfaction_surveys(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| satisfaction_responses_token_key | UNIQUE | `UNIQUE (token)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_satisfaction_responses_company_id | btree | company_id | não | sim |  | `CREATE INDEX idx_satisfaction_responses_company_id ON public.satisfaction_responses USING btree (company_id)` |
| idx_satisfaction_responses_org | btree | organization_id, responded_at | não | sim |  | `CREATE INDEX idx_satisfaction_responses_org ON public.satisfaction_responses USING btree (organization_id, responded_at DESC)` |
| idx_satisfaction_responses_survey | btree | survey_id, responded_at | não | sim |  | `CREATE INDEX idx_satisfaction_responses_survey ON public.satisfaction_responses USING btree (survey_id, responded_at DESC)` |
| idx_satisfaction_responses_token | btree | token | não | sim |  | `CREATE INDEX idx_satisfaction_responses_token ON public.satisfaction_responses USING btree (token)` |
| satisfaction_responses_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX satisfaction_responses_pkey ON public.satisfaction_responses USING btree (id)` |
| satisfaction_responses_token_key | btree | token | sim | sim |  | `CREATE UNIQUE INDEX satisfaction_responses_token_key ON public.satisfaction_responses USING btree (token)` |


## Policies (RLS)

### `Admins delete responses`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view responses`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert responses`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_satisfaction_responses | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

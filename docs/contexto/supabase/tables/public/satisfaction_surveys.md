# public.satisfaction_surveys

> Pesquisas de NPS/CSAT por organizacao (GAPS-ENTERPRISE).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.satisfaction_stats |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `kind` | `text` | não |  |  |  |
| 5 | `question` | `text` | não |  |  |  |
| 6 | `scale_max` | `integer` | não | `10` |  |  |
| 7 | `active` | `boolean` | não | `true` |  |  |
| 8 | `created_by` | `uuid` | não | `auth.uid()` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| satisfaction_surveys_kind_check | CHECK | `CHECK (kind = ANY (ARRAY['nps'::text, 'csat'::text]))` |  |  | sim |
| satisfaction_surveys_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| satisfaction_surveys_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| satisfaction_surveys_scale_max_check | CHECK | `CHECK (scale_max >= 2 AND scale_max <= 10)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.satisfaction_responses | satisfaction_responses_survey_id_fkey | survey_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_satisfaction_surveys_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_satisfaction_surveys_org ON public.satisfaction_surveys USING btree (organization_id, created_at DESC)` |
| satisfaction_surveys_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX satisfaction_surveys_pkey ON public.satisfaction_surveys USING btree (id)` |


## Policies (RLS)

### `Admins delete surveys`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view surveys`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert surveys`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update surveys`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_satisfaction_surveys | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_satisfaction_surveys_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

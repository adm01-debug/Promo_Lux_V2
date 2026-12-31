# public.lead_score_models

> Modelo de lead score treinado por organizacao (I2). Pesos aprendidos da diferenca de media entre empresas com deal ganho e perdido.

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


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `versao` | `text` | não |  |  |  |
| 4 | `treinado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 5 | `amostra_n` | `integer` | não | `0` |  |  |
| 6 | `positivos` | `integer` | não | `0` |  |  |
| 7 | `negativos` | `integer` | não | `0` |  |  |
| 8 | `acuracia` | `numeric(5,4)` | sim |  |  |  |
| 9 | `pesos` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 10 | `escala` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 11 | `limiar` | `integer` | não | `70` |  |  |
| 12 | `ativo` | `boolean` | não | `true` |  |  |
| 13 | `criado_por` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lead_score_models_acuracia_check | CHECK | `CHECK (acuracia IS NULL OR acuracia >= 0::numeric AND acuracia <= 1::numeric)` |  |  | sim |
| lead_score_models_amostra_n_check | CHECK | `CHECK (amostra_n >= 0)` |  |  | sim |
| lead_score_models_limiar_check | CHECK | `CHECK (limiar >= 0 AND limiar <= 100)` |  |  | sim |
| lead_score_models_negativos_check | CHECK | `CHECK (negativos >= 0)` |  |  | sim |
| lead_score_models_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| lead_score_models_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| lead_score_models_positivos_check | CHECK | `CHECK (positivos >= 0)` |  |  | sim |
| lead_score_models_versao_unica | UNIQUE | `UNIQUE (organization_id, versao)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| lead_score_models_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lead_score_models_pkey ON public.lead_score_models USING btree (id)` |
| lead_score_models_um_ativo | btree | organization_id | sim | sim | `ativo` | `CREATE UNIQUE INDEX lead_score_models_um_ativo ON public.lead_score_models USING btree (organization_id) WHERE ativo` |
| lead_score_models_versao_unica | btree | organization_id, versao | sim | sim |  | `CREATE UNIQUE INDEX lead_score_models_versao_unica ON public.lead_score_models USING btree (organization_id, versao)` |


## Policies (RLS)

### `lead_score_models: admin escreve`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `lead_score_models: membro le`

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

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_lead_score_models | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

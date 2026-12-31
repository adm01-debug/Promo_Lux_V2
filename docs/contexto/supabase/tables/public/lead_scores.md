# public.lead_scores

> Nota de lead calculada por stakeholder, com a faixa (tier), os sinais que pesaram e a versao do modelo.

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
| 2 | `stakeholder_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 4 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 5 | `score` | `integer` | não | `0` |  |  |
| 6 | `tier` | `text` | não | `'cold'::text` |  |  |
| 7 | `signals` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 8 | `model_version` | `text` | não | `'v1'::text` |  |  |
| 9 | `computed_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lead_scores_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| lead_scores_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| lead_scores_score_check | CHECK | `CHECK (score >= 0 AND score <= 100)` |  |  | sim |
| lead_scores_stakeholder_id_fkey | FOREIGN KEY | `FOREIGN KEY (stakeholder_id) REFERENCES stakeholders(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| lead_scores_stakeholder_id_key | UNIQUE | `UNIQUE (stakeholder_id)` |  |  | sim |
| lead_scores_tier_check | CHECK | `CHECK (tier = ANY (ARRAY['hot'::text, 'warm'::text, 'cold'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_lead_scores_org_tier | btree | organization_id, tier, score | não | sim |  | `CREATE INDEX idx_lead_scores_org_tier ON public.lead_scores USING btree (organization_id, tier, score DESC)` |
| idx_lead_scores_score | btree | organization_id, score | não | sim |  | `CREATE INDEX idx_lead_scores_score ON public.lead_scores USING btree (organization_id, score DESC)` |
| lead_scores_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lead_scores_pkey ON public.lead_scores USING btree (id)` |
| lead_scores_stakeholder_id_key | btree | stakeholder_id | sim | sim |  | `CREATE UNIQUE INDEX lead_scores_stakeholder_id_key ON public.lead_scores USING btree (stakeholder_id)` |


## Policies (RLS)

### `Admins delete lead_scores`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(((organization_id IS NULL) AND (user_id = auth.uid())) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `Members update lead_scores`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members upsert own lead_scores`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members view lead_scores`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(((organization_id IS NULL) AND (user_id = auth.uid())) OR is_org_member(organization_id, auth.uid()))` |
| WITH CHECK |  |

### `Service manage lead_scores`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_lead_scores_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_org_do_pai | BEFORE | INSERT | ROW | enabled | public.lux_preenche_organizacao_da_linha_pai |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

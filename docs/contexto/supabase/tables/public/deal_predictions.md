# public.deal_predictions

> Previsao calculada para a negociacao: probabilidade de ganho, data provavel de fechamento, valor ponderado e o que pesou.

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
| 2 | `deal_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 4 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 5 | `win_probability` | `integer` | não | `0` |  |  |
| 6 | `predicted_close_date` | `date` | sim |  |  |  |
| 7 | `weighted_value` | `numeric` | não | `0` |  |  |
| 8 | `drivers` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 9 | `model_version` | `text` | não | `'v1'::text` |  |  |
| 10 | `computed_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deal_predictions_deal_id_fkey | FOREIGN KEY | `FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_predictions_deal_id_key | UNIQUE | `UNIQUE (deal_id)` |  |  | sim |
| deal_predictions_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_predictions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| deal_predictions_win_probability_check | CHECK | `CHECK (win_probability >= 0 AND win_probability <= 100)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deal_predictions_deal_id_key | btree | deal_id | sim | sim |  | `CREATE UNIQUE INDEX deal_predictions_deal_id_key ON public.deal_predictions USING btree (deal_id)` |
| deal_predictions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deal_predictions_pkey ON public.deal_predictions USING btree (id)` |
| idx_deal_predictions_close | btree | predicted_close_date | não | sim |  | `CREATE INDEX idx_deal_predictions_close ON public.deal_predictions USING btree (predicted_close_date)` |
| idx_deal_predictions_org | btree | organization_id, win_probability | não | sim |  | `CREATE INDEX idx_deal_predictions_org ON public.deal_predictions USING btree (organization_id, win_probability DESC)` |


## Policies (RLS)

### `Admins delete deal_predictions`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members update deal_predictions`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members upsert deal_predictions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members view deal_predictions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (EXISTS ( SELECT 1    FROM deals d   WHERE ((d.id = deal_predictions.deal_id) AND (d.deleted_at IS NULL) AND deal_visivel(d.company_id, d.user_id, d.organization_id)))))` |
| WITH CHECK |  |

### `Service manage deal_predictions`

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
| trg_deal_predictions_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_org_do_pai | BEFORE | INSERT | ROW | enabled | public.lux_preenche_organizacao_da_linha_pai |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

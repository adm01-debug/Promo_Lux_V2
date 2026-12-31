# public.deal_lost_reasons

> Catálogo de motivos de perda por organização (GAPS-ENTERPRISE:83).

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
| usada por views | public.deal_lost_reason_stats |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | sim |  |  | Opcional (E022): as regras de acesso so mostram a usuarios as linhas com empresa. |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `label` | `text` | não |  |  |  |
| 5 | `category` | `text` | não | `'other'::text` |  |  |
| 6 | `active` | `boolean` | não | `true` |  |  |
| 7 | `position` | `integer` | não | `0` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deal_lost_reasons_category_check | CHECK | `CHECK (category = ANY (ARRAY['price'::text, 'competitor'::text, 'timing'::text, 'no_budget'::text, 'no_fit'::text, 'no_response'::text, 'internal'::text, 'other'::text]))` |  |  | sim |
| deal_lost_reasons_label_org_uniq | UNIQUE | `UNIQUE (organization_id, label)` |  |  | sim |
| deal_lost_reasons_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_lost_reasons_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.deals | deals_lost_reason_id_fkey | lost_reason_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deal_lost_reasons_label_org_uniq | btree | organization_id, label | sim | sim |  | `CREATE UNIQUE INDEX deal_lost_reasons_label_org_uniq ON public.deal_lost_reasons USING btree (organization_id, label)` |
| deal_lost_reasons_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deal_lost_reasons_pkey ON public.deal_lost_reasons USING btree (id)` |
| idx_deal_lost_reasons_org | btree | organization_id, position | não | sim |  | `CREATE INDEX idx_deal_lost_reasons_org ON public.deal_lost_reasons USING btree (organization_id, "position")` |


## Policies (RLS)

### `Admins delete lost reasons`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `Members view lost reasons`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |
| WITH CHECK |  |

### `SDR+ insert lost reasons`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'sdr'::app_role))` |

### `SDR+ update lost reasons`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'sdr'::app_role))` |
| WITH CHECK | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'sdr'::app_role))` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_deal_lost_reasons | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_deal_lost_reasons_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

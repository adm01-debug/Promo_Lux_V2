# public.intent_signals

> Sinal de intencao de compra detectado para uma empresa (vaga, noticia, mudanca de time), com tipo e forca.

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
| 2 | `company_id` | `uuid` | sim |  |  |  |
| 3 | `company_name` | `text` | não |  |  |  |
| 4 | `type` | `text` | não | `'website_visit'::text` |  |  |
| 5 | `signal` | `text` | não |  |  |  |
| 6 | `strength` | `text` | não | `'medium'::text` |  |  |
| 7 | `details` | `text` | sim |  |  |  |
| 8 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 11 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| intent_signals_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| intent_signals_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| intent_signals_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| intent_signals_type_check | CHECK | `CHECK (type = ANY (ARRAY['website_visit'::text, 'hiring'::text, 'funding'::text, 'tech_adoption'::text, 'content_engagement'::text, 'news'::text, 'layoffs'::text, 'exec_change'::text]))` |  |  | sim |
| intent_signals_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_intent_signals_company_id | btree | company_id | não | sim |  | `CREATE INDEX idx_intent_signals_company_id ON public.intent_signals USING btree (company_id)` |
| idx_intent_signals_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_intent_signals_org ON public.intent_signals USING btree (organization_id)` |
| idx_intent_signals_strength | btree | strength | não | sim |  | `CREATE INDEX idx_intent_signals_strength ON public.intent_signals USING btree (strength)` |
| idx_intent_signals_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_intent_signals_user_created ON public.intent_signals USING btree (user_id, created_at DESC)` |
| idx_intent_signals_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_intent_signals_user_id ON public.intent_signals USING btree (user_id)` |
| intent_signals_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX intent_signals_pkey ON public.intent_signals USING btree (id)` |


## Policies (RLS)

### `Admins delete intent_signals`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view intent_signals`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert intent_signals`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update intent_signals`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `Service can manage intent_signals`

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
| trg_audit_intent_signals | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_prevent_user_id_change_intent_signals | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

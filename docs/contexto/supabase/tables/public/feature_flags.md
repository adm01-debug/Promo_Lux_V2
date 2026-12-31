# public.feature_flags

> Chave de funcionalidade ligada ou desligada, por organizacao, com a configuracao extra de cada uma.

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


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 4 | `organization_id` | `uuid` | sim |  |  | Opcional (E022): sem empresa = chave global, vale para todas. |
| 5 | `flag_key` | `text` | sim |  |  |  |
| 6 | `is_enabled` | `boolean` | sim | `false` |  |  |
| 7 | `config` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 8 | `description` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| feature_flags_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| feature_flags_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| feature_flags_flag_key_uk | btree | flag_key | sim | sim |  | `CREATE UNIQUE INDEX feature_flags_flag_key_uk ON public.feature_flags USING btree (flag_key)` |
| feature_flags_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX feature_flags_pkey ON public.feature_flags USING btree (id)` |
| idx_feature_flags_organization_id | btree | organization_id | não | sim |  | `CREATE INDEX idx_feature_flags_organization_id ON public.feature_flags USING btree (organization_id)` |


## Policies (RLS)

### `Admins insert feature flags`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_role(auth.uid(), 'admin'::app_role) AND COALESCE(((auth.jwt() ->> 'aal'::text) = 'aal2'::text), false))` |

### `Admins update feature flags`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_role(auth.uid(), 'admin'::app_role) AND COALESCE(((auth.jwt() ->> 'aal'::text) = 'aal2'::text), false))` |
| WITH CHECK | `(has_role(auth.uid(), 'admin'::app_role) AND COALESCE(((auth.jwt() ->> 'aal'::text) = 'aal2'::text), false))` |

### `Authenticated users view global feature flags`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(organization_id IS NULL)` |
| WITH CHECK |  |

### `Users can view their org feature flags`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() IN ( SELECT organization_members.user_id    FROM organization_members   WHERE (organization_members.organization_id = feature_flags.organization_id)))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_feature_flags | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| update_feature_flags_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

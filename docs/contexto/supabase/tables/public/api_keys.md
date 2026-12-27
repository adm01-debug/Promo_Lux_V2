# public.api_keys

> Chave da API publica: prefixo visivel, hash do segredo, escopos, validade e ultimo uso.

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
| 2 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `prefix` | `text` | não |  |  |  |
| 5 | `key_hash` | `text` | não |  |  |  |
| 6 | `scopes` | `text[]` | não | `ARRAY['read'::text]` |  |  |
| 7 | `last_used_at` | `timestamp with time zone` | sim |  |  |  |
| 8 | `expires_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `active` | `boolean` | não | `true` |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 12 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `interna` | `boolean` | não | `false` |  | Chave de teste do proprio sistema: fora do consumo mostrado e da cota da organizacao. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| api_keys_key_hash_key | UNIQUE | `UNIQUE (key_hash)` |  |  | sim |
| api_keys_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| api_keys_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.api_rate_limits | api_rate_limits_api_key_id_fkey | api_key_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| api_keys_key_hash_key | btree | key_hash | sim | sim |  | `CREATE UNIQUE INDEX api_keys_key_hash_key ON public.api_keys USING btree (key_hash)` |
| api_keys_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX api_keys_pkey ON public.api_keys USING btree (id)` |
| idx_api_keys_active | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_api_keys_active ON public.api_keys USING btree (organization_id) WHERE (deleted_at IS NULL)` |
| idx_api_keys_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_api_keys_deleted ON public.api_keys USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_api_keys_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_api_keys_org ON public.api_keys USING btree (organization_id)` |
| idx_api_keys_user | btree | user_id | não | sim |  | `CREATE INDEX idx_api_keys_user ON public.api_keys USING btree (user_id)` |


## Policies (RLS)

### `Admins delete api_keys`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |

### `Admins insert api_keys`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Admins update api_keys`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `Admins view api_keys`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Quem pode excluir enxerga a lixeira de api_keys`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `Service manage api_keys`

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
| guard_api_key_interna | BEFORE | INSERT OR UPDATE | ROW | enabled | public.guard_api_key_interna |
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_api_keys | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.bi_embed_tokens

> Tokens publicos de BI embutido por organizacao. Somente o hash SHA-256 e guardado; a edge bi-embed troca o token por dados agregados somente-leitura.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `token_prefix` | `text` | não |  |  |  |
| 5 | `token_hash` | `text` | não |  |  |  |
| 6 | `allowed_reports` | `text[]` | não | `ARRAY['summary'::text, 'funnel'::text, 'sectors'::text, 'sources'::text, 'campaigns'::text, 'scrapes'::text, 'workflows'::text]` |  |  |
| 7 | `active` | `boolean` | não | `true` |  |  |
| 8 | `expires_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `last_used_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `views` | `bigint` | não | `0` |  |  |
| 11 | `created_by` | `uuid` | sim | `auth.uid()` |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| bi_embed_tokens_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| bi_embed_tokens_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| bi_embed_tokens_token_hash_key | UNIQUE | `UNIQUE (token_hash)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| bi_embed_tokens_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX bi_embed_tokens_pkey ON public.bi_embed_tokens USING btree (id)` |
| bi_embed_tokens_token_hash_key | btree | token_hash | sim | sim |  | `CREATE UNIQUE INDEX bi_embed_tokens_token_hash_key ON public.bi_embed_tokens USING btree (token_hash)` |
| idx_bi_embed_tokens_org | btree | organization_id | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_bi_embed_tokens_org ON public.bi_embed_tokens USING btree (organization_id) WHERE (deleted_at IS NULL)` |


## Policies (RLS)

### `bi_embed_tokens_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |

### `bi_embed_tokens_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND (created_by = ( SELECT auth.uid() AS uid)) AND aal2_quando_mfa_obrigatorio())` |

### `bi_embed_tokens_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `bi_embed_tokens_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_bi_embed_tokens_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

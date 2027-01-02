# public.oauth_state_nonces

> Etapa 164: nonce de uso unico do fluxo OAuth de e-mail (10 min). Apagado no callback; so service_role acessa.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `nonce` | `text` | não |  |  |  |
| 2 | `user_id` | `uuid` | não |  |  |  |
| 3 | `provider` | `text` | não |  |  |  |
| 4 | `scope_type` | `text` | não |  |  |  |
| 5 | `organization_id` | `uuid` | sim |  |  | Opcional (E022): conexao de conta de e-mail por usuario sem empresa. |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `expires_at` | `timestamp with time zone` | não | `(now() + '00:10:00'::interval)` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| oauth_state_nonces_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| oauth_state_nonces_pkey | PRIMARY KEY | `PRIMARY KEY (nonce)` |  |  | sim |
| oauth_state_nonces_provider_check | CHECK | `CHECK (provider = ANY (ARRAY['gmail'::text, 'outlook'::text]))` |  |  | sim |
| oauth_state_nonces_scope_type_check | CHECK | `CHECK (scope_type = ANY (ARRAY['user'::text, 'organization'::text]))` |  |  | sim |
| oauth_state_nonces_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_oauth_state_nonces_organization_id | btree | organization_id | não | sim |  | `CREATE INDEX idx_oauth_state_nonces_organization_id ON public.oauth_state_nonces USING btree (organization_id)` |
| idx_oauth_state_nonces_user_expires | btree | user_id, expires_at | não | sim |  | `CREATE INDEX idx_oauth_state_nonces_user_expires ON public.oauth_state_nonces USING btree (user_id, expires_at)` |
| oauth_state_nonces_pkey | btree | nonce | sim | sim |  | `CREATE UNIQUE INDEX oauth_state_nonces_pkey ON public.oauth_state_nonces USING btree (nonce)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

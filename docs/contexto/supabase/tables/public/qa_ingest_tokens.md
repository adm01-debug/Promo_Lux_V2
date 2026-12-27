# public.qa_ingest_tokens

> Tokens de ingestao do pipeline de QA (somente hash SHA-256). Sem policies de RLS: acesso exclusivo da edge function qa-ingest-run via service_role.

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
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `label` | `text` | não | `'CI'::text` |  |  |
| 3 | `token_hash` | `text` | não |  |  | encode(sha256(token::bytea),'hex') — mesmo formato usado por org_integrations/SCIM. |
| 4 | `created_by` | `uuid` | sim |  |  |  |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `last_used_at` | `timestamp with time zone` | sim |  |  |  |
| 7 | `revoked_at` | `timestamp with time zone` | sim |  |  | Preenchido no revoke; tokens revogados sao rejeitados e nao podem ser reativados. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| qa_ingest_tokens_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| qa_ingest_tokens_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_qa_ingest_tokens_created_by | btree | created_by | não | sim |  | `CREATE INDEX idx_qa_ingest_tokens_created_by ON public.qa_ingest_tokens USING btree (created_by)` |
| qa_ingest_tokens_active_idx | btree | created_at | não | sim | `(revoked_at IS NULL)` | `CREATE INDEX qa_ingest_tokens_active_idx ON public.qa_ingest_tokens USING btree (created_at DESC) WHERE (revoked_at IS NULL)` |
| qa_ingest_tokens_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX qa_ingest_tokens_pkey ON public.qa_ingest_tokens USING btree (id)` |
| qa_ingest_tokens_token_hash_key | btree | token_hash | sim | sim |  | `CREATE UNIQUE INDEX qa_ingest_tokens_token_hash_key ON public.qa_ingest_tokens USING btree (token_hash)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_qa_ingest_tokens | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

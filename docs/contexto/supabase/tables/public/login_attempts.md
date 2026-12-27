# public.login_attempts

> Tentativas de login: quando, e-mail, IP, navegador, meio e resultado (sucesso, falha, bloqueado). O resultado vem das sessoes reais do Auth, nao da tela.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `email` | `text` | não |  |  |  |
| 4 | `user_id` | `uuid` | sim |  |  |  |
| 5 | `ip` | `text` | sim |  |  |  |
| 6 | `user_agent` | `text` | sim |  |  |  |
| 7 | `metodo` | `text` | não | `'password'::text` |  |  |
| 8 | `resultado` | `text` | não | `'pendente'::text` |  |  |
| 9 | `repeticoes` | `integer` | não | `1` |  |  |
| 10 | `ultima_em` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `session_id` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| login_attempts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| login_attempts_resultado_check | CHECK | `CHECK (resultado = ANY (ARRAY['pendente'::text, 'sucesso'::text, 'falha'::text, 'bloqueado'::text]))` |  |  | sim |
| login_attempts_session_id_key | UNIQUE | `UNIQUE (session_id)` |  |  | sim |
| login_attempts_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_login_attempts_created_at | btree | created_at | não | sim |  | `CREATE INDEX idx_login_attempts_created_at ON public.login_attempts USING btree (created_at DESC)` |
| idx_login_attempts_pendentes | btree | email, created_at | não | sim | `(resultado = 'pendente'::text)` | `CREATE INDEX idx_login_attempts_pendentes ON public.login_attempts USING btree (email, created_at DESC) WHERE (resultado = 'pendente'::text)` |
| idx_login_attempts_user_id | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_login_attempts_user_id ON public.login_attempts USING btree (user_id, created_at DESC)` |
| login_attempts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX login_attempts_pkey ON public.login_attempts USING btree (id)` |
| login_attempts_session_id_key | btree | session_id | sim | sim |  | `CREATE UNIQUE INDEX login_attempts_session_id_key ON public.login_attempts USING btree (session_id)` |


## Policies (RLS)

### `Servico interno apenas`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `false` |
| WITH CHECK | `false` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | SELECT |

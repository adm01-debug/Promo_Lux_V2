# public.push_subscriptions

> Assinaturas Web Push (PWA) por navegador e usuario. Escrita so pelo proprio dono da assinatura; envio pela edge push-send com service_role.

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
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `endpoint` | `text` | não |  |  |  |
| 5 | `p256dh` | `text` | não |  |  |  |
| 6 | `auth` | `text` | não |  |  |  |
| 7 | `user_agent` | `text` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `last_seen_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| push_subscriptions_endpoint_key | UNIQUE | `UNIQUE (endpoint)` |  |  | sim |
| push_subscriptions_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| push_subscriptions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| push_subscriptions_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_push_subscriptions_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_push_subscriptions_org ON public.push_subscriptions USING btree (organization_id)` |
| idx_push_subscriptions_user | btree | user_id | não | sim |  | `CREATE INDEX idx_push_subscriptions_user ON public.push_subscriptions USING btree (user_id)` |
| push_subscriptions_endpoint_key | btree | endpoint | sim | sim |  | `CREATE UNIQUE INDEX push_subscriptions_endpoint_key ON public.push_subscriptions USING btree (endpoint)` |
| push_subscriptions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX push_subscriptions_pkey ON public.push_subscriptions USING btree (id)` |


## Policies (RLS)

### `push_subscriptions_delete_own`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |

### `push_subscriptions_insert_own`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |

### `push_subscriptions_select_own`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |
| WITH CHECK |  |

### `push_subscriptions_update_own`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK | `((user_id = auth.uid()) AND is_org_member(organization_id, auth.uid()))` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |
| trg_audit_push_subscriptions | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

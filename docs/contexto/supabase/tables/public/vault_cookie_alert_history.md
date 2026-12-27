# public.vault_cookie_alert_history

> Alertas de cookie/segredo proximo do vencimento ja disparados, com a severidade.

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
| 2 | `servico` | `text` | não |  |  |  |
| 3 | `severity` | `text` | não |  |  |  |
| 4 | `reason` | `text` | não |  |  |  |
| 5 | `days_until_expiry` | `integer` | sim |  |  |  |
| 6 | `triggered_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| vault_cookie_alert_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| vault_cookie_alert_history_servico_check | CHECK | `CHECK (servico = ANY (ARRAY['lusha'::text, 'leadcontact'::text, 'linkedin'::text, 'vault'::text]))` |  |  | sim |
| vault_cookie_alert_history_severity_check | CHECK | `CHECK (severity = ANY (ARRAY['warning'::text, 'critical'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_vault_alerts_servico_time | btree | servico, triggered_at | não | sim |  | `CREATE INDEX idx_vault_alerts_servico_time ON public.vault_cookie_alert_history USING btree (servico, triggered_at DESC)` |
| vault_cookie_alert_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX vault_cookie_alert_history_pkey ON public.vault_cookie_alert_history USING btree (id)` |


## Policies (RLS)

### `vault_cookie_alert_history_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

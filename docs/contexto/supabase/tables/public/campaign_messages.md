# public.campaign_messages

> Cada e-mail realmente enviado por uma campanha: passo, conta de envio, provedor, identificadores da mensagem e estado da entrega.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `campaign_id` | `uuid` | não |  |  |  |
| 5 | `recipient_id` | `uuid` | não |  |  |  |
| 6 | `email_account_id` | `uuid` | sim |  |  |  |
| 7 | `step_index` | `integer` | não | `0` |  |  |
| 8 | `provider` | `text` | sim |  |  |  |
| 9 | `provider_message_id` | `text` | sim |  |  |  |
| 10 | `rfc822_message_id` | `text` | sim |  |  |  |
| 11 | `thread_id` | `text` | sim |  |  |  |
| 12 | `subject` | `text` | sim |  |  |  |
| 13 | `sent_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `delivery_status` | `text` | sim |  |  | sending = reservada por uma execucao e ainda sem resposta do provedor; sent = confirmada; failed = provedor recusou; needs_review = presa em sending e mandada para revisao humana (ver etapa 062). NULL = anterior ao controle de reserva. |
| 16 | `sending_started_at` | `timestamp with time zone` | sim |  |  |  |
| 17 | `send_error` | `text` | sim |  |  |  |
| 18 | `channel` | `text` | não | `'email'::text` |  | email (default, conta em email_account_id) \| whatsapp \| sms (log em message_log_id). |
| 19 | `message_log_id` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaign_messages_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_messages_channel_check | CHECK | `CHECK (channel = ANY (ARRAY['email'::text, 'whatsapp'::text, 'sms'::text]))` |  |  | sim |
| campaign_messages_delivery_status_check | CHECK | `CHECK (delivery_status IS NULL OR (delivery_status = ANY (ARRAY['sending'::text, 'sent'::text, 'failed'::text, 'needs_review'::text])))` |  |  | sim |
| campaign_messages_email_account_id_fkey | FOREIGN KEY | `FOREIGN KEY (email_account_id) REFERENCES email_accounts(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_messages_email_account_por_canal | CHECK | `CHECK (channel <> 'email'::text OR email_account_id IS NOT NULL)` |  |  | sim |
| campaign_messages_message_log_id_fkey | FOREIGN KEY | `FOREIGN KEY (message_log_id) REFERENCES message_logs(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_messages_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| campaign_messages_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| campaign_messages_recipient_id_fkey | FOREIGN KEY | `FOREIGN KEY (recipient_id) REFERENCES campaign_recipients(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_replies | campaign_replies_message_id_fkey | message_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaign_messages_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaign_messages_pkey ON public.campaign_messages USING btree (id)` |
| idx_campaign_messages_campaign | btree | campaign_id | não | sim |  | `CREATE INDEX idx_campaign_messages_campaign ON public.campaign_messages USING btree (campaign_id)` |
| idx_campaign_messages_email_account | btree | email_account_id | não | sim |  | `CREATE INDEX idx_campaign_messages_email_account ON public.campaign_messages USING btree (email_account_id)` |
| idx_campaign_messages_message_log | btree | message_log_id | não | sim | `(message_log_id IS NOT NULL)` | `CREATE INDEX idx_campaign_messages_message_log ON public.campaign_messages USING btree (message_log_id) WHERE (message_log_id IS NOT NULL)` |
| idx_campaign_messages_needs_review | btree | campaign_id, created_at | não | sim | `(delivery_status = 'needs_review'::text)` | `CREATE INDEX idx_campaign_messages_needs_review ON public.campaign_messages USING btree (campaign_id, created_at DESC) WHERE (delivery_status = 'needs_review'::text)` |
| idx_campaign_messages_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_campaign_messages_org_created ON public.campaign_messages USING btree (organization_id, created_at DESC)` |
| idx_campaign_messages_recipient | btree | recipient_id | não | sim |  | `CREATE INDEX idx_campaign_messages_recipient ON public.campaign_messages USING btree (recipient_id)` |
| idx_campaign_messages_recipient_step_unique | btree | recipient_id, step_index | sim | sim |  | `CREATE UNIQUE INDEX idx_campaign_messages_recipient_step_unique ON public.campaign_messages USING btree (recipient_id, step_index)` |
| idx_campaign_messages_rfc | btree | rfc822_message_id | não | sim |  | `CREATE INDEX idx_campaign_messages_rfc ON public.campaign_messages USING btree (rfc822_message_id)` |
| idx_campaign_messages_sending_stuck | btree |  | não | sim | `(delivery_status = 'sending'::text)` | `CREATE INDEX idx_campaign_messages_sending_stuck ON public.campaign_messages USING btree (COALESCE(sending_started_at, created_at)) WHERE (delivery_status = 'sending'::text)` |
| idx_campaign_messages_thread | btree | thread_id | não | sim |  | `CREATE INDEX idx_campaign_messages_thread ON public.campaign_messages USING btree (thread_id)` |


## Policies (RLS)

### `Admin delete messages`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Org members view messages`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert messages`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_campaign_messages | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

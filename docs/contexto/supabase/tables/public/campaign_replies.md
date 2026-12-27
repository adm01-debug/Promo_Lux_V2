# public.campaign_replies

> Resposta recebida em uma campanha (remetente, assunto, trecho e corpo), ligada ao destinatario e a mensagem original.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `campaign_id` | `uuid` | não |  |  |  |
| 4 | `recipient_id` | `uuid` | não |  |  |  |
| 5 | `message_id` | `uuid` | sim |  |  |  |
| 6 | `email_account_id` | `uuid` | sim |  |  |  |
| 7 | `provider` | `text` | não |  |  |  |
| 8 | `provider_message_id` | `text` | não |  |  |  |
| 9 | `thread_id` | `text` | sim |  |  |  |
| 10 | `in_reply_to` | `text` | sim |  |  |  |
| 11 | `from_email` | `text` | sim |  |  |  |
| 12 | `from_name` | `text` | sim |  |  |  |
| 13 | `subject` | `text` | sim |  |  |  |
| 14 | `snippet` | `text` | sim |  |  |  |
| 15 | `body_text` | `text` | sim |  |  |  |
| 16 | `received_at` | `timestamp with time zone` | não |  |  |  |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaign_replies_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_replies_email_account_id_fkey | FOREIGN KEY | `FOREIGN KEY (email_account_id) REFERENCES email_accounts(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_replies_message_id_fkey | FOREIGN KEY | `FOREIGN KEY (message_id) REFERENCES campaign_messages(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_replies_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| campaign_replies_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| campaign_replies_recipient_id_fkey | FOREIGN KEY | `FOREIGN KEY (recipient_id) REFERENCES campaign_recipients(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaign_replies_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaign_replies_pkey ON public.campaign_replies USING btree (id)` |
| idx_campaign_replies_campaign | btree | campaign_id | não | sim |  | `CREATE INDEX idx_campaign_replies_campaign ON public.campaign_replies USING btree (campaign_id)` |
| idx_campaign_replies_campaign_received | btree | campaign_id, received_at | não | sim |  | `CREATE INDEX idx_campaign_replies_campaign_received ON public.campaign_replies USING btree (campaign_id, received_at DESC)` |
| idx_campaign_replies_email_account | btree | email_account_id | não | sim |  | `CREATE INDEX idx_campaign_replies_email_account ON public.campaign_replies USING btree (email_account_id)` |
| idx_campaign_replies_message | btree | message_id | não | sim |  | `CREATE INDEX idx_campaign_replies_message ON public.campaign_replies USING btree (message_id)` |
| idx_campaign_replies_org_received | btree | organization_id, received_at | não | sim |  | `CREATE INDEX idx_campaign_replies_org_received ON public.campaign_replies USING btree (organization_id, received_at DESC)` |
| idx_campaign_replies_provider_msg | btree | provider, provider_message_id | sim | sim |  | `CREATE UNIQUE INDEX idx_campaign_replies_provider_msg ON public.campaign_replies USING btree (provider, provider_message_id)` |
| idx_campaign_replies_recipient | btree | recipient_id | não | sim |  | `CREATE INDEX idx_campaign_replies_recipient ON public.campaign_replies USING btree (recipient_id)` |


## Policies (RLS)

### `Org members view replies`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_campaign_replies | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

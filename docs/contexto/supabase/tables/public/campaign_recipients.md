# public.campaign_recipients

> Pessoa incluida numa campanha e o estado dela na sequencia: passo atual, aberturas, cliques, resposta e descadastro.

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
| 2 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `campaign_id` | `uuid` | não |  |  |  |
| 5 | `stakeholder_id` | `uuid` | sim |  |  |  |
| 6 | `company_id` | `uuid` | sim |  |  |  |
| 7 | `email` | `text` | não |  |  |  |
| 8 | `full_name` | `text` | sim |  |  |  |
| 9 | `status` | `text` | não | `'pending'::text` |  |  |
| 10 | `sent_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `first_opened_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `last_opened_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `open_count` | `integer` | não | `0` |  |  |
| 14 | `first_clicked_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `last_clicked_at` | `timestamp with time zone` | sim |  |  |  |
| 16 | `click_count` | `integer` | não | `0` |  |  |
| 17 | `replied_at` | `timestamp with time zone` | sim |  |  |  |
| 18 | `bounced_at` | `timestamp with time zone` | sim |  |  |  |
| 19 | `unsubscribed_at` | `timestamp with time zone` | sim |  |  |  |
| 20 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 21 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 22 | `current_step` | `integer` | não | `0` |  |  |
| 23 | `next_action_at` | `timestamp with time zone` | não | `now()` |  |  |
| 24 | `sequence_completed_at` | `timestamp with time zone` | sim |  |  |  |
| 25 | `last_step_error` | `text` | sim |  |  |  |
| 26 | `variant` | `text` | sim |  |  |  |
| 27 | `personalized_subject` | `text` | sim |  |  | Assunto escrito para este destinatario (email-writer-bulk). Nulo = usa o assunto do passo da sequencia. |
| 28 | `personalized_body` | `text` | sim |  |  | Corpo escrito para este destinatario (email-writer-bulk). Nulo = usa o corpo do passo da sequencia. |
| 29 | `personalized_step` | `integer` | sim |  |  | Indice do passo da sequencia a que o texto personalizado se aplica. |
| 30 | `personalized_at` | `timestamp with time zone` | sim |  |  |  |
| 31 | `personalized_by` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaign_recipients_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_recipients_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_recipients_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| campaign_recipients_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| campaign_recipients_stakeholder_id_fkey | FOREIGN KEY | `FOREIGN KEY (stakeholder_id) REFERENCES stakeholders(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_recipients_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'queued'::text, 'sent'::text, 'failed'::text, 'bounced'::text, 'unsubscribed'::text, 'replied'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_events | campaign_events_recipient_id_fkey | recipient_id | CASCADE |
| public.campaign_messages | campaign_messages_recipient_id_fkey | recipient_id | CASCADE |
| public.campaign_replies | campaign_replies_recipient_id_fkey | recipient_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaign_recipients_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaign_recipients_pkey ON public.campaign_recipients USING btree (id)` |
| idx_campaign_recipients_campaign | btree | campaign_id | não | sim |  | `CREATE INDEX idx_campaign_recipients_campaign ON public.campaign_recipients USING btree (campaign_id)` |
| idx_campaign_recipients_campaign_stakeholder | btree | campaign_id, stakeholder_id | sim | sim |  | `CREATE UNIQUE INDEX idx_campaign_recipients_campaign_stakeholder ON public.campaign_recipients USING btree (campaign_id, stakeholder_id)` |
| idx_campaign_recipients_campaign_status | btree | campaign_id, status | não | sim |  | `CREATE INDEX idx_campaign_recipients_campaign_status ON public.campaign_recipients USING btree (campaign_id, status)` |
| idx_campaign_recipients_company | btree | company_id | não | sim |  | `CREATE INDEX idx_campaign_recipients_company ON public.campaign_recipients USING btree (company_id)` |
| idx_campaign_recipients_email | btree | campaign_id, email | não | sim |  | `CREATE INDEX idx_campaign_recipients_email ON public.campaign_recipients USING btree (campaign_id, email)` |
| idx_campaign_recipients_next_action | btree | campaign_id, next_action_at | não | sim | `(sequence_completed_at IS NULL)` | `CREATE INDEX idx_campaign_recipients_next_action ON public.campaign_recipients USING btree (campaign_id, next_action_at) WHERE (sequence_completed_at IS NULL)` |
| idx_campaign_recipients_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_campaign_recipients_org ON public.campaign_recipients USING btree (organization_id)` |
| idx_campaign_recipients_personalized_pendente | btree | campaign_id, personalized_step | não | sim | `(personalized_body IS NULL)` | `CREATE INDEX idx_campaign_recipients_personalized_pendente ON public.campaign_recipients USING btree (campaign_id, personalized_step) WHERE (personalized_body IS NULL)` |
| idx_campaign_recipients_stakeholder | btree | stakeholder_id | não | sim |  | `CREATE INDEX idx_campaign_recipients_stakeholder ON public.campaign_recipients USING btree (stakeholder_id)` |
| idx_campaign_recipients_variant | btree | campaign_id, variant | não | sim |  | `CREATE INDEX idx_campaign_recipients_variant ON public.campaign_recipients USING btree (campaign_id, variant)` |


## Policies (RLS)

### `Admin delete recipients`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Org members view recipients`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert recipients`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update recipients`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| sync_suppression_on_recipient_status | AFTER | UPDATE | ROW | enabled | public.sync_suppression_from_recipient |
| trg_audit_campaign_recipients | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_campaign_recipients_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_recipient_ciclo_de_vida | AFTER | UPDATE | ROW | enabled | public.trg_recipient_ciclo_de_vida |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

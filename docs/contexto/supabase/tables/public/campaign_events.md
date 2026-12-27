# public.campaign_events

> Evento de rastreio de campanha (abertura, clique, descadastro) com URL, IP e agente, usado para montar as taxas.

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
| 5 | `event_type` | `text` | não |  |  |  |
| 6 | `url` | `text` | sim |  |  |  |
| 7 | `ip_address` | `text` | sim |  |  |  |
| 8 | `user_agent` | `text` | sim |  |  |  |
| 9 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 10 | `occurred_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaign_events_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_events_event_type_check | CHECK | `CHECK (event_type = ANY (ARRAY['open'::text, 'click'::text, 'bounce'::text, 'unsubscribe'::text, 'reply'::text, 'sent'::text]))` |  |  | sim |
| campaign_events_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| campaign_events_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| campaign_events_recipient_id_fkey | FOREIGN KEY | `FOREIGN KEY (recipient_id) REFERENCES campaign_recipients(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaign_events_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaign_events_pkey ON public.campaign_events USING btree (id)` |
| idx_campaign_events_campaign | btree | campaign_id | não | sim |  | `CREATE INDEX idx_campaign_events_campaign ON public.campaign_events USING btree (campaign_id)` |
| idx_campaign_events_campaign_occurred | btree | campaign_id, occurred_at | não | sim |  | `CREATE INDEX idx_campaign_events_campaign_occurred ON public.campaign_events USING btree (campaign_id, occurred_at DESC)` |
| idx_campaign_events_occurred_brin | brin | occurred_at | não | sim |  | `CREATE INDEX idx_campaign_events_occurred_brin ON public.campaign_events USING brin (occurred_at) WITH (pages_per_range='32')` |
| idx_campaign_events_org_occurred | btree | organization_id, occurred_at | não | sim |  | `CREATE INDEX idx_campaign_events_org_occurred ON public.campaign_events USING btree (organization_id, occurred_at DESC)` |
| idx_campaign_events_recipient | btree | recipient_id | não | sim |  | `CREATE INDEX idx_campaign_events_recipient ON public.campaign_events USING btree (recipient_id)` |
| idx_campaign_events_recipient_type_url_time | btree | recipient_id, event_type, occurred_at | não | sim |  | `CREATE INDEX idx_campaign_events_recipient_type_url_time ON public.campaign_events USING btree (recipient_id, event_type, occurred_at DESC)` |
| idx_campaign_events_type_time | btree | event_type, occurred_at | não | sim |  | `CREATE INDEX idx_campaign_events_type_time ON public.campaign_events USING btree (event_type, occurred_at DESC)` |


## Policies (RLS)

### `Org members view events`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

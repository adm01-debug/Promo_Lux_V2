# public.campaign_warmup_state

> Aquecimento da campanha: em que dia da rampa ela esta e quantos e-mails ja sairam hoje.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `campaign_id` | `uuid` | não |  |  |  |
| 4 | `current_day` | `integer` | não | `1` |  |  |
| 5 | `emails_sent_today` | `integer` | não | `0` |  |  |
| 6 | `last_reset_date` | `date` | não | `CURRENT_DATE` |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaign_warmup_state_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_warmup_state_campaign_id_key | UNIQUE | `UNIQUE (campaign_id)` |  |  | sim |
| campaign_warmup_state_current_day_check | CHECK | `CHECK (current_day > 0)` |  |  | sim |
| campaign_warmup_state_emails_sent_today_check | CHECK | `CHECK (emails_sent_today >= 0)` |  |  | sim |
| campaign_warmup_state_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_warmup_state_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaign_warmup_state_campaign_id_key | btree | campaign_id | sim | sim |  | `CREATE UNIQUE INDEX campaign_warmup_state_campaign_id_key ON public.campaign_warmup_state USING btree (campaign_id)` |
| campaign_warmup_state_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaign_warmup_state_pkey ON public.campaign_warmup_state USING btree (id)` |
| idx_campaign_warmup_state_org | btree | organization_id, last_reset_date | não | sim |  | `CREATE INDEX idx_campaign_warmup_state_org ON public.campaign_warmup_state USING btree (organization_id, last_reset_date DESC)` |


## Policies (RLS)

### `Members view campaign_warmup_state`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service manage campaign_warmup_state`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_campaign_warmup_state | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_campaign_warmup_state_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

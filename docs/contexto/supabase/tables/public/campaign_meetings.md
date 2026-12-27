# public.campaign_meetings

> Uma linha por empresa que virou cliente por campanha. Fonte de campaigns.meetings: garante que o ganho conta uma vez so.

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
| 4 | `company_id` | `uuid` | não |  |  |  |
| 5 | `deal_id` | `uuid` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| campaign_meetings_campaign_id_fkey | FOREIGN KEY | `FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_meetings_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_meetings_deal_id_fkey | FOREIGN KEY | `FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| campaign_meetings_empresa_unica | UNIQUE | `UNIQUE (company_id, campaign_id)` |  |  | sim |
| campaign_meetings_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| campaign_meetings_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| campaign_meetings_empresa_unica | btree | company_id, campaign_id | sim | sim |  | `CREATE UNIQUE INDEX campaign_meetings_empresa_unica ON public.campaign_meetings USING btree (company_id, campaign_id)` |
| campaign_meetings_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX campaign_meetings_pkey ON public.campaign_meetings USING btree (id)` |
| idx_campaign_meetings_campaign_id | btree | campaign_id | não | sim |  | `CREATE INDEX idx_campaign_meetings_campaign_id ON public.campaign_meetings USING btree (campaign_id)` |
| idx_campaign_meetings_deal_id | btree | deal_id | não | sim |  | `CREATE INDEX idx_campaign_meetings_deal_id ON public.campaign_meetings USING btree (deal_id)` |
| idx_campaign_meetings_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_campaign_meetings_org ON public.campaign_meetings USING btree (organization_id, created_at DESC)` |


## Policies (RLS)

### `Membros leem reunioes de campanha`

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
| trg_audit_campaign_meetings | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

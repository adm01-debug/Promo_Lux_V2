# public.automation_alerts

> Quem quer ser avisado de qual evento de automacao e por qual canal.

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
| 2 | `user_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 4 | `event_type` | `text` | não |  |  |  |
| 5 | `delivery_method` | `text` | não |  |  |  |
| 6 | `is_active` | `boolean` | sim | `true` |  |  |
| 7 | `created_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | sim | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| automation_alerts_empresa_obrigatoria | CHECK | `CHECK (organization_id IS NOT NULL)` |  |  | sim |
| automation_alerts_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| automation_alerts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| automation_alerts_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| automation_alerts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX automation_alerts_pkey ON public.automation_alerts USING btree (id)` |
| idx_automation_alerts_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_automation_alerts_org ON public.automation_alerts USING btree (organization_id)` |
| idx_automation_alerts_user | btree | user_id | não | sim |  | `CREATE INDEX idx_automation_alerts_user ON public.automation_alerts USING btree (user_id)` |


## Policies (RLS)

### `Users can manage their own alerts`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| update_automation_alerts_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

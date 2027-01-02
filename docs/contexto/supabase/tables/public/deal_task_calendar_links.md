# public.deal_task_calendar_links

> Vinculo bidirecional entre deal_tasks e o evento no Google Calendar / Outlook. versao_enviada/versao_recebida sao hashes do conteudo empurrado e do conteudo lido, usados para nao sobrescrever dos dois lados ao mesmo tempo.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `task_id` | `uuid` | não |  |  |  |
| 4 | `email_account_id` | `uuid` | não |  |  |  |
| 5 | `evento_id` | `text` | não |  |  |  |
| 6 | `versao_enviada` | `text` | sim |  |  |  |
| 7 | `versao_recebida` | `text` | sim |  |  |  |
| 8 | `last_synced_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `last_error` | `text` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| deal_task_calendar_links_email_account_id_fkey | FOREIGN KEY | `FOREIGN KEY (email_account_id) REFERENCES email_accounts(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_task_calendar_links_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| deal_task_calendar_links_task_id_fkey | FOREIGN KEY | `FOREIGN KEY (task_id) REFERENCES deal_tasks(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| deal_task_calendar_links_unico | UNIQUE | `UNIQUE (task_id, email_account_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| deal_task_calendar_links_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX deal_task_calendar_links_pkey ON public.deal_task_calendar_links USING btree (id)` |
| deal_task_calendar_links_unico | btree | task_id, email_account_id | sim | sim |  | `CREATE UNIQUE INDEX deal_task_calendar_links_unico ON public.deal_task_calendar_links USING btree (task_id, email_account_id)` |
| idx_dtc_links_conta | btree | email_account_id | não | sim |  | `CREATE INDEX idx_dtc_links_conta ON public.deal_task_calendar_links USING btree (email_account_id)` |
| idx_dtc_links_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_dtc_links_org ON public.deal_task_calendar_links USING btree (organization_id)` |
| ux_dtc_links_evento | btree | email_account_id, evento_id | sim | sim |  | `CREATE UNIQUE INDEX ux_dtc_links_evento ON public.deal_task_calendar_links USING btree (email_account_id, evento_id)` |


## Policies (RLS)

### `Admins delete task calendar links`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view task calendar links`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert task calendar links`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update task calendar links`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `Service task calendar links`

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
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |
| trg_dtc_links_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

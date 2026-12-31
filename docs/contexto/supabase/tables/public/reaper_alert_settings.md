# public.reaper_alert_settings

> Quando o limpador de tarefas travadas deve alertar: minimo de itens mortos por rodada e horas sem rodar.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `singleton` | `boolean` | não | `true` |  |  |
| 3 | `enabled` | `boolean` | não | `true` |  |  |
| 4 | `consecutive` | `integer` | não | `1` |  |  |
| 5 | `min_dead_per_run` | `integer` | não | `1` |  |  |
| 6 | `no_run_hours` | `integer` | não | `2` |  |  |
| 7 | `cooldown_hours` | `integer` | não | `6` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| reaper_alert_settings_consecutive_check | CHECK | `CHECK (consecutive >= 1 AND consecutive <= 20)` |  |  | sim |
| reaper_alert_settings_cooldown_hours_check | CHECK | `CHECK (cooldown_hours >= 1 AND cooldown_hours <= 168)` |  |  | sim |
| reaper_alert_settings_min_dead_per_run_check | CHECK | `CHECK (min_dead_per_run >= 0)` |  |  | sim |
| reaper_alert_settings_no_run_hours_check | CHECK | `CHECK (no_run_hours >= 1 AND no_run_hours <= 168)` |  |  | sim |
| reaper_alert_settings_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| reaper_alert_settings_singleton_check | CHECK | `CHECK (singleton = true)` |  |  | sim |
| reaper_alert_settings_singleton_key | UNIQUE | `UNIQUE (singleton)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| reaper_alert_settings_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX reaper_alert_settings_pkey ON public.reaper_alert_settings USING btree (id)` |
| reaper_alert_settings_singleton_key | btree | singleton | sim | sim |  | `CREATE UNIQUE INDEX reaper_alert_settings_singleton_key ON public.reaper_alert_settings USING btree (singleton)` |


## Policies (RLS)

### `admins read reaper settings`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `admins update reaper settings`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `mfa_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |

### `mfa_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |

### `mfa_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |

### `service_role manages reaper settings`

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
| trg_audit_reaper_alert_settings | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_reaper_alert_settings_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.sla_alert_settings

> Percentual de violacao de prazo que dispara alerta, a janela observada e a amostra minima.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 7 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `enabled` | `boolean` | não | `true` |  |  |
| 3 | `window_hours` | `integer` | não | `24` |  |  |
| 4 | `breach_pct` | `numeric` | não | `20` |  |  |
| 5 | `min_sample` | `integer` | não | `20` |  |  |
| 6 | `cooldown_hours` | `integer` | não | `6` |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sla_alert_settings_breach_pct_check | CHECK | `CHECK (breach_pct >= 1::numeric AND breach_pct <= 100::numeric)` |  |  | sim |
| sla_alert_settings_cooldown_hours_check | CHECK | `CHECK (cooldown_hours >= 1 AND cooldown_hours <= 168)` |  |  | sim |
| sla_alert_settings_min_sample_check | CHECK | `CHECK (min_sample >= 1 AND min_sample <= 10000)` |  |  | sim |
| sla_alert_settings_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| sla_alert_settings_window_hours_check | CHECK | `CHECK (window_hours >= 1 AND window_hours <= 168)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| sla_alert_settings_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sla_alert_settings_pkey ON public.sla_alert_settings USING btree (id)` |


## Policies (RLS)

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

### `sla_alert_settings_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `sla_alert_settings_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `sla_alert_settings_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `sla_alert_settings_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_sla_alert_settings | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| update_sla_alert_settings_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.circuit_breaker_alert_settings

> A partir de quantas falhas o disjuntor avisa, e a carencia entre avisos.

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
| 1 | `id` | `boolean` | não | `true` |  |  |
| 2 | `enabled` | `boolean` | não | `true` |  |  |
| 3 | `alert_on_open` | `boolean` | não | `true` |  |  |
| 4 | `failure_count_threshold` | `integer` | não | `3` |  |  |
| 5 | `cooldown_minutes` | `integer` | não | `30` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| circuit_breaker_alert_settings_cooldown_minutes_check | CHECK | `CHECK (cooldown_minutes >= 1)` |  |  | sim |
| circuit_breaker_alert_settings_failure_count_threshold_check | CHECK | `CHECK (failure_count_threshold >= 1)` |  |  | sim |
| circuit_breaker_alert_settings_id_check | CHECK | `CHECK (id = true)` |  |  | sim |
| circuit_breaker_alert_settings_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| circuit_breaker_alert_settings_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX circuit_breaker_alert_settings_pkey ON public.circuit_breaker_alert_settings USING btree (id)` |


## Policies (RLS)

### `Admins alteram settings`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `Service role gerencia settings`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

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


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_cb_settings_touch | BEFORE | UPDATE | ROW | enabled | public.circuit_breaker_settings_touch |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

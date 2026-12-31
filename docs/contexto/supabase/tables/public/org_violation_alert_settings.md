# public.org_violation_alert_settings

> A partir de quantas tentativas de acesso fora da organizacao o alerta de violacao dispara.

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
| 1 | `organization_id` | `uuid` | não |  |  |  |
| 2 | `enabled` | `boolean` | não | `true` |  |  |
| 3 | `threshold` | `integer` | não | `10` |  |  |
| 4 | `window_minutes` | `integer` | não | `60` |  |  |
| 5 | `cooldown_minutes` | `integer` | não | `30` |  |  |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_by` | `uuid` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| org_violation_alert_settings_cooldown_minutes_check | CHECK | `CHECK (cooldown_minutes >= 1 AND cooldown_minutes <= 1440)` |  |  | sim |
| org_violation_alert_settings_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| org_violation_alert_settings_pkey | PRIMARY KEY | `PRIMARY KEY (organization_id)` |  |  | sim |
| org_violation_alert_settings_threshold_check | CHECK | `CHECK (threshold >= 1)` |  |  | sim |
| org_violation_alert_settings_window_minutes_check | CHECK | `CHECK (window_minutes >= 5 AND window_minutes <= 1440)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| org_violation_alert_settings_pkey | btree | organization_id | sim | sim |  | `CREATE UNIQUE INDEX org_violation_alert_settings_pkey ON public.org_violation_alert_settings USING btree (organization_id)` |


## Policies (RLS)

### `Admins can delete settings`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins can read settings`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins can update settings`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Admins can upsert settings`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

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
| trg_org_violation_alert_settings_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

# public.warmup_profiles

> Regra de aquecimento da organizacao: quantos e-mails por dia no inicio, incremento, teto, dias da semana e janela de envio.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 8 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `start_per_day` | `integer` | não | `20` |  |  |
| 4 | `daily_increment` | `integer` | não | `10` |  |  |
| 5 | `max_per_day` | `integer` | não | `200` |  |  |
| 6 | `ramp_days` | `integer` | não | `14` |  |  |
| 7 | `allowed_weekdays` | `smallint[]` | não | `'{1,2,3,4,5}'::smallint[]` |  |  |
| 8 | `send_window_start` | `smallint` | não | `9` |  |  |
| 9 | `send_window_end` | `smallint` | não | `18` |  |  |
| 10 | `enabled` | `boolean` | não | `true` |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| warmup_profiles_daily_increment_check | CHECK | `CHECK (daily_increment >= 0)` |  |  | sim |
| warmup_profiles_max_per_day_check | CHECK | `CHECK (max_per_day > 0)` |  |  | sim |
| warmup_profiles_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| warmup_profiles_organization_id_key | UNIQUE | `UNIQUE (organization_id)` |  |  | sim |
| warmup_profiles_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| warmup_profiles_ramp_days_check | CHECK | `CHECK (ramp_days > 0)` |  |  | sim |
| warmup_profiles_send_window_end_check | CHECK | `CHECK (send_window_end >= 0 AND send_window_end <= 23)` |  |  | sim |
| warmup_profiles_send_window_start_check | CHECK | `CHECK (send_window_start >= 0 AND send_window_start <= 23)` |  |  | sim |
| warmup_profiles_start_per_day_check | CHECK | `CHECK (start_per_day > 0)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| warmup_profiles_organization_id_key | btree | organization_id | sim | sim |  | `CREATE UNIQUE INDEX warmup_profiles_organization_id_key ON public.warmup_profiles USING btree (organization_id)` |
| warmup_profiles_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX warmup_profiles_pkey ON public.warmup_profiles USING btree (id)` |


## Policies (RLS)

### `Admins delete warmup_profiles`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Admins insert warmup_profiles`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Admins update warmup_profiles`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |

### `Members view warmup_profiles`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service manage warmup_profiles`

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
| trg_audit_warmup_profiles | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_warmup_profiles_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

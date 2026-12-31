# public.queue_sla_defaults

> Prazo padrao de cada tipo de fila e se ele pode ser ajustado automaticamente.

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
| 1 | `queue_kind` | `text` | não |  |  |  |
| 2 | `sla_seconds` | `integer` | não |  |  |  |
| 3 | `auto_tune` | `boolean` | não | `true` |  |  |
| 4 | `source` | `text` | não | `'manual'::text` |  |  |
| 5 | `last_applied_at` | `timestamp with time zone` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| queue_sla_defaults_pkey | PRIMARY KEY | `PRIMARY KEY (queue_kind)` |  |  | sim |
| queue_sla_defaults_queue_kind_check | CHECK | `CHECK (queue_kind = ANY (ARRAY['scrape'::text, 'web'::text, 'instagram'::text]))` |  |  | sim |
| queue_sla_defaults_sla_seconds_check | CHECK | `CHECK (sla_seconds >= 60 AND sla_seconds <= 3600)` |  |  | sim |
| queue_sla_defaults_source_check | CHECK | `CHECK (source = ANY (ARRAY['manual'::text, 'recommendation'::text, 'seed'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| queue_sla_defaults_pkey | btree | queue_kind | sim | sim |  | `CREATE UNIQUE INDEX queue_sla_defaults_pkey ON public.queue_sla_defaults USING btree (queue_kind)` |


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

### `queue_sla_defaults_so_admin_apaga`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `queue_sla_defaults_so_admin_edita`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `queue_sla_defaults_so_admin_grava`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_role(auth.uid(), 'admin'::app_role)` |

### `queue_sla_defaults_so_admin_le`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `queue_sla_defaults_svc`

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
| trg_log_queue_sla_change | AFTER | INSERT OR UPDATE | ROW | enabled | public.log_queue_sla_change |
| update_queue_sla_defaults_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

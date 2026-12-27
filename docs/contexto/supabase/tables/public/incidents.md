# public.incidents

> Incidente publicado na pagina de status: impacto, componentes afetados, estado e post-mortem.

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
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `title` | `text` | não |  |  |  |
| 5 | `impact` | `text` | não | `'minor'::text` |  |  |
| 6 | `status` | `text` | não | `'investigating'::text` |  |  |
| 7 | `components` | `text[]` | não | `'{}'::text[]` |  |  |
| 8 | `body` | `text` | sim |  |  |  |
| 9 | `postmortem` | `text` | sim |  |  |  |
| 10 | `started_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `resolved_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `is_public` | `boolean` | não | `false` |  | Divulgar este incidente na pagina publica /status. Default false: incidente e interno ate um admin da organizacao decidir publicar. Lido por public.get_public_status(); escrita protegida pelo trigger trg_incidents_is_public_admin. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| incidents_impact_check | CHECK | `CHECK (impact = ANY (ARRAY['none'::text, 'minor'::text, 'major'::text, 'critical'::text]))` |  |  | sim |
| incidents_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| incidents_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| incidents_status_check | CHECK | `CHECK (status = ANY (ARRAY['investigating'::text, 'identified'::text, 'monitoring'::text, 'resolved'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_incidents_open | btree | started_at | não | sim | `((resolved_at IS NULL) AND (deleted_at IS NULL))` | `CREATE INDEX idx_incidents_open ON public.incidents USING btree (started_at DESC) WHERE ((resolved_at IS NULL) AND (deleted_at IS NULL))` |
| idx_incidents_org | btree | organization_id, started_at | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_incidents_org ON public.incidents USING btree (organization_id, started_at DESC) WHERE (deleted_at IS NULL)` |
| idx_incidents_public | btree | started_at | não | sim | `(is_public AND (deleted_at IS NULL))` | `CREATE INDEX idx_incidents_public ON public.incidents USING btree (started_at DESC) WHERE (is_public AND (deleted_at IS NULL))` |
| incidents_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX incidents_pkey ON public.incidents USING btree (id)` |


## Policies (RLS)

### `Admins delete incidents`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members insert incidents`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members update incidents`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Members view incidents`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL))` |
| WITH CHECK |  |

### `Service manage incidents`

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
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_incidents | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_incidents_is_public_admin | BEFORE | INSERT OR UPDATE | ROW | enabled | public.enforce_incident_public_admin |
| trg_incidents_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

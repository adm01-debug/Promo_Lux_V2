# public.org_integrations

> Integracoes externas por org (HubSpot, Salesforce, Slack, etc.)

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `provider` | `text` | não |  |  |  |
| 4 | `config` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 5 | `enabled` | `boolean` | não | `true` |  |  |
| 6 | `last_synced_at` | `timestamp with time zone` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| org_integrations_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| org_integrations_organization_id_provider_key | UNIQUE | `UNIQUE (organization_id, provider)` |  |  | sim |
| org_integrations_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| org_integrations_organization_id_provider_key | btree | organization_id, provider | sim | sim |  | `CREATE UNIQUE INDEX org_integrations_organization_id_provider_key ON public.org_integrations USING btree (organization_id, provider)` |
| org_integrations_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX org_integrations_pkey ON public.org_integrations USING btree (id)` |


## Policies (RLS)

### `admins delete integrations`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK |  |

### `admins insert integrations`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `admins update integrations`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |
| WITH CHECK | `(has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role) AND aal2_quando_mfa_obrigatorio())` |

### `admins view integrations`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, ( SELECT auth.uid() AS uid), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_org_integrations | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

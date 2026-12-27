# public.company_reviews

> Avaliacoes publicas da empresa (nota, texto e resposta do dono) trazidas do Google Maps.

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
| 3 | `company_id` | `uuid` | não |  |  |  |
| 4 | `external_id` | `text` | sim |  |  |  |
| 5 | `author_name` | `text` | sim |  |  |  |
| 6 | `author_avatar` | `text` | sim |  |  |  |
| 7 | `rating` | `numeric(2,1)` | sim |  |  |  |
| 8 | `comment` | `text` | sim |  |  |  |
| 9 | `owner_response` | `text` | sim |  |  |  |
| 10 | `reviewed_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `raw_data` | `jsonb` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| company_reviews_company_id_fkey | FOREIGN KEY | `FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| company_reviews_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| company_reviews_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| company_reviews_company_idx | btree | company_id, reviewed_at | não | sim |  | `CREATE INDEX company_reviews_company_idx ON public.company_reviews USING btree (company_id, reviewed_at DESC)` |
| company_reviews_ext_uk | btree | company_id, external_id | sim | sim | `(external_id IS NOT NULL)` | `CREATE UNIQUE INDEX company_reviews_ext_uk ON public.company_reviews USING btree (company_id, external_id) WHERE (external_id IS NOT NULL)` |
| company_reviews_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX company_reviews_pkey ON public.company_reviews USING btree (id)` |
| idx_company_reviews_organization_id | btree | organization_id | não | sim |  | `CREATE INDEX idx_company_reviews_organization_id ON public.company_reviews USING btree (organization_id)` |


## Policies (RLS)

### `org members delete company_reviews`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `org members read company_reviews`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `org members update company_reviews`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `org members write company_reviews`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_company_reviews | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

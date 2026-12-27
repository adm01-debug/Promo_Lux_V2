# public.changelog_entries

> Novidades do produto publicadas para os usuarios (titulo, texto, categoria e versao).

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `slug` | `text` | não |  |  |  |
| 3 | `title` | `text` | não |  |  |  |
| 4 | `body` | `text` | não | `''::text` |  |  |
| 5 | `category` | `text` | não | `'feature'::text` |  |  |
| 6 | `version` | `text` | sim |  |  |  |
| 7 | `published_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| changelog_entries_category_check | CHECK | `CHECK (category = ANY (ARRAY['feature'::text, 'fix'::text, 'improvement'::text, 'security'::text, 'breaking'::text]))` |  |  | sim |
| changelog_entries_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| changelog_entries_slug_key | UNIQUE | `UNIQUE (slug)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| changelog_entries_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX changelog_entries_pkey ON public.changelog_entries USING btree (id)` |
| changelog_entries_slug_key | btree | slug | sim | sim |  | `CREATE UNIQUE INDEX changelog_entries_slug_key ON public.changelog_entries USING btree (slug)` |
| idx_changelog_published | btree | published_at | não | sim |  | `CREATE INDEX idx_changelog_published ON public.changelog_entries USING btree (published_at DESC)` |


## Policies (RLS)

### `Authenticated view changelog`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |

### `Service manage changelog`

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
| trg_audit_changelog_entries | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |

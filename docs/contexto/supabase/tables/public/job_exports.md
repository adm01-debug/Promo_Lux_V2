# public.job_exports

> Pedido de exportacao do resultado de uma raspagem (formato, estado e link do arquivo).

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
| 2 | `job_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 5 | `format` | `text` | não |  |  |  |
| 6 | `status` | `text` | sim | `'pending'::text` |  |  |
| 7 | `file_url` | `text` | sim |  |  | Caminho do CSV no bucket privado job-exports. So aceita o caminho canonico da propria linha (<user_id>/<job_id>/<id>.csv): sem isso daria para apontar para o arquivo de outra empresa (A-006). |
| 8 | `created_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 9 | `arquivado_em` | `timestamp with time zone` | sim |  |  | E090: momento em que o CSV foi copiado para o bucket frio job-exports-arquivo, antes do expurgo. NULL = nunca arquivado (ou nunca expurgado). |
| 10 | `arquivo_bytes` | `bigint` | sim |  |  | E090: tamanho em bytes do objeto arquivado no bucket frio. |
| 11 | `arquivo_objeto` | `text` | sim |  |  | E090: caminho do objeto dentro de job-exports-arquivo (mesmo nome do objeto ativo). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| job_exports_file_url_canonico | CHECK | `CHECK (file_url IS NULL OR file_url = (((((user_id::text \|\| '/'::text) \|\| job_id::text) \|\| '/'::text) \|\| id::text) \|\| '.csv'::text)) NOT VALID` |  |  | não |
| job_exports_job_id_fkey | FOREIGN KEY | `FOREIGN KEY (job_id) REFERENCES scrape_jobs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| job_exports_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| job_exports_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| job_exports_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'ready'::text, 'completed'::text, 'expired'::text, 'failed'::text]))` |  |  | sim |
| job_exports_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_job_exports_arquivado | btree | created_at | não | sim | `(arquivado_em IS NOT NULL)` | `CREATE INDEX idx_job_exports_arquivado ON public.job_exports USING btree (created_at) WHERE (arquivado_em IS NOT NULL)` |
| idx_job_exports_expiravel | btree | created_at | não | sim | `(file_url IS NOT NULL)` | `CREATE INDEX idx_job_exports_expiravel ON public.job_exports USING btree (created_at) WHERE (file_url IS NOT NULL)` |
| idx_job_exports_job | btree | job_id | não | sim |  | `CREATE INDEX idx_job_exports_job ON public.job_exports USING btree (job_id)` |
| idx_job_exports_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_job_exports_org ON public.job_exports USING btree (organization_id)` |
| idx_job_exports_user | btree | user_id | não | sim |  | `CREATE INDEX idx_job_exports_user ON public.job_exports USING btree (user_id)` |
| job_exports_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX job_exports_pkey ON public.job_exports USING btree (id)` |


## Policies (RLS)

### `Dono apaga as proprias exportacoes`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK |  |

### `Dono atualiza exportacao com caminho canonico`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK | `((auth.uid() = user_id) AND ((file_url IS NULL) OR (file_url = ((((((user_id)::text \|\| '/'::text) \|\| (job_id)::text) \|\| '/'::text) \|\| (id)::text) \|\| '.csv'::text))))` |

### `Dono cria exportacao com caminho canonico`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `((auth.uid() = user_id) AND ((file_url IS NULL) OR (file_url = ((((((user_id)::text \|\| '/'::text) \|\| (job_id)::text) \|\| '/'::text) \|\| (id)::text) \|\| '.csv'::text))))` |

### `Dono le as proprias exportacoes`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_job_exports | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_org_do_pai | BEFORE | INSERT | ROW | enabled | public.lux_preenche_organizacao_da_linha_pai |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |

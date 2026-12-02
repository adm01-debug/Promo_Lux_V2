-- Etapa 165: a API publica passou a gravar em `idempotency_keys`
-- (`supabase/functions/public-api/index.ts`). Duas coisas sobre essa tabela:
--
-- 1. O achado G19-2 diz que ela "nao tem nenhum indice". No versionado isso
--    nao se sustenta: a PRIMARY KEY (id) e a UNIQUE (user_id, key) de
--    20260513140150 ja criam dois indices, e a UNIQUE e exatamente o indice
--    que a consulta de duplicidade usa (`user_id` + `key`). O que falta de
--    verdade e indice para a limpeza por idade, que varre a tabela toda — e
--    esse e o que esta migration cria.
--    NAO VERIFICADO no banco de producao: esta sessao nao tem MCP de SQL para
--    `pttzwlbidamibjssqiqb` (AGENTS.md, secao Banco). A afirmacao acima vale
--    para as migrations do repositorio.
--
-- 2. Divergencia versionado x banco (registrada na etapa 008, NAO corrigida
--    aqui): `20260513165326` declara a coluna `organization_id`, mas a tabela
--    ja havia sido criada sem ela em `20260513140150` e a segunda criacao
--    virou no-op — logo a coluna provavelmente NAO existe no banco real.
--    Nenhum codigo desta PR le ou escreve `organization_id` nessa tabela
--    (public-api e gmaps-proxy usam so `user_id` + `key`), de proposito.
--    Resolver a divergencia e decisao do dono: ou a coluna entra por ALTER
--    TABLE, ou a declaracao sai do versionado. Nao foi tocada.

-- SOBREPOSICAO CONHECIDA: a PR #376 (branch claude/infra-indices-banco-261202-0530,
-- aberta em paralelo) cria o MESMO indice em
-- `20261202053300_idempotency_keys_indice_created_at.sql`, com a mesma
-- conclusao sobre o achado G19-2. Os dois statements sao `IF NOT EXISTS`:
-- quem aplicar primeiro cria, o outro vira no-op, e nao ha conflito de git
-- (arquivos diferentes). Se as duas PRs forem mergeadas, uma das duas
-- migrations pode ser apagada depois, sem efeito no banco.
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_created_at
  ON public.idempotency_keys (created_at);

COMMENT ON TABLE public.idempotency_keys IS
  'Resposta guardada por (user_id, key) para reenvio de gravacao. Usada por public-api (etapa 165) e gmaps-proxy. Sem rotina de expurgo ativa: a funcao cleanup_old_idempotency_keys nao esta ligada a trigger nem a cron.';

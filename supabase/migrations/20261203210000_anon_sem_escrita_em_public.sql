-- Etapa 023 (seguimento) — `anon` pode escrever em 95 tabelas de `public`, e
-- `auth_rate_limits` e a pior delas: a unica policy liberava tudo para
-- `public`/`anon`.
--
-- O guard `check-anon-grants-view.sh` olha funcoes SECURITY DEFINER, nao tabelas,
-- por isso esse buraco passou. Estado medido em producao (2026-12-04):
--   95 tabelas com INSERT/UPDATE/DELETE para `anon` (285 privilegios);
--   94 tabelas legiveis por `anon`;
--   `auth_rate_limits`: policy "Servico interno apenas" FOR ALL TO public
--   USING (false) e sem WITH CHECK — e o INSERT de anon nao e barrado pela
--   policy (sem WITH CHECK em ALL, o Postgres usa apenas o USING). Basta alguem
--   trocar essa policy para USING (true) "temporariamente" — o caminho ja esteve
--   assim na migration original de 20260513164237 — para qualquer visitante sem
--   login trancar contas alheias gravando linhas na tabela, que guarda por
--   e-mail/IP o numero de tentativas e o instante de desbloqueio.
--
-- Hoje o RLS de todas as 127 tabelas esta ligado e as policies sao restritivas,
-- entao o grant sozinho nao vaza dado. O risco e estrutural: qualquer policy
-- nova escrita sem `TO` explicita reabre a tabela para visitante sem login.
-- Nenhuma role publica precisa escrever direto: o front grava pela sessao
-- autenticada (`authenticated`) e o backend/edges usam `service_role`.

-- a policy viva usa o nome acentuado desde 20260514211542; o sem acento e
-- residuo de drift. Os dois nomes sao derrubados por robustez.
DROP POLICY IF EXISTS "Serviço interno apenas" ON public.auth_rate_limits;
DROP POLICY IF EXISTS "Servico interno apenas" ON public.auth_rate_limits;
DROP POLICY IF EXISTS "System can manage auth rate limits" ON public.auth_rate_limits;

CREATE POLICY "Servico interno apenas"
  ON public.auth_rate_limits
  FOR ALL
  TO public
  USING (false)
  WITH CHECK (false);

-- `authenticated` perde INSERT/UPDATE/DELETE (so o service_role escreve), mas
-- mantem o SELECT que ja tinha: sem ele a role perde a tabela inteira, e o
-- `GRANT SELECT TO authenticated` da varredura abaixo nao a devolve (a tabela
-- deixa de aparecer no laco, que filtra por INSERT de `anon`).
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.auth_rate_limits FROM anon, authenticated;
GRANT SELECT ON TABLE public.auth_rate_limits TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.auth_rate_limits TO service_role;

-- `auth_rate_limits` nasceu fora do versionamento (20260513164237) e recebeu,
-- com todas as outras, os grants padrao do projeto para `anon`/`authenticated`.
-- A varredura e das 95 tabelas que herdaram escrita para `anon`.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT c.oid::regclass AS tabela,
           has_table_privilege('authenticated', c.oid, 'SELECT') AS leitura_authenticated
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND has_table_privilege('anon', c.oid, 'INSERT')
  LOOP
    EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE %s FROM anon, authenticated', r.tabela);
    -- So devolve a leitura a `authenticated` onde ela ja existia: 8 tabelas de
    -- infraestrutura (auth_rate_limits, cron_*, qa_ingest_tokens, ...) nunca
    -- foram legiveis pela role e continuam assim; o RLS ja as negava.
    IF r.leitura_authenticated THEN
      EXECUTE format('GRANT SELECT ON TABLE %s TO authenticated', r.tabela);
    END IF;
  END LOOP;
END
$$;

-- Tabela criada depois desta migration nasce sem escrita para `anon`, que nao
-- precisa dela em lugar algum (o front anonimo so chama RPC da etapa 037).
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon;


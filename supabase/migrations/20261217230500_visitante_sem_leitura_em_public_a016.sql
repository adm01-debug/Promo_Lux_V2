-- =============================================================================
-- A-016 — Visitante sem login deixa de ter leitura em `public`
-- -----------------------------------------------------------------------------
-- Achado: `anon` (quem chega sem sessao, so com a chave publica) tinha SELECT em
-- dezenas de tabelas e views de `public` — inclusive `api_keys`, `email_accounts`,
-- `audit_logs`, `user_roles` e `organization_invites`. Quem segurava era apenas a
-- RLS linha a linha; qualquer policy nova mal escrita (ou `USING (true)`) virava
-- vazamento sem login. Pior: views criadas depois de
-- `20261203210000_anon_sem_escrita_em_public.sql` voltaram a nascer com TODOS os
-- privilegios para `anon` (INSERT/UPDATE/DELETE/TRUNCATE em 9 views, medido no
-- Postgres descartavel), porque os DEFAULT PRIVILEGES do projeto continuavam
-- concedendo tudo.
--
-- Correcao em duas partes:
--   1. tira todo privilegio de tabela/view de `anon` em `public`;
--   2. muda os DEFAULT PRIVILEGES para que objeto novo NAO nasca liberado — sem
--      isso a limpeza dura ate a proxima migration que cria uma view.
--
-- O que continua funcionando: a pagina publica de pesquisa (`/survey/:token`) le
-- e grava por RPC SECURITY DEFINER, e o `anon` mantem EXECUTE nessas funcoes
-- (privilegio de funcao, outra coisa); `track-click`, `track-open` e `mcp` usam
-- service_role. O front logado atua como `authenticated`, nao como `anon`.
--
-- ⚠️ Merge em `main` aplica em producao pelo Supabase Branching.
-- =============================================================================

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Objeto novo nao nasce mais liberado para visitante. Vale para o que for criado
-- pelo papel que roda as migrations; o grant explicito continua possivel quando
-- alguma tabela precisar mesmo ser publica (nenhuma precisa hoje).
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;

COMMENT ON SCHEMA public IS
  'Schema da aplicacao. Visitante sem login (anon) nao tem privilegio de tabela nem de view aqui (A-016): o que e publico passa por RPC SECURITY DEFINER com EXECUTE para anon.';

-- --- Tela: o dono precisa ENXERGAR essa postura -----------------------------
-- Sem um lugar para olhar, "visitante nao le nada" vira promessa de commit. Esta
-- RPC alimenta o cartao "Visitante sem login" no painel de seguranca
-- (Configuracoes > Seguranca). So admin de plataforma le; nao devolve dado de
-- cliente nenhum, so a contagem de privilegios de `anon`.
CREATE OR REPLACE FUNCTION public.exposicao_de_visitante()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _legiveis text[];
  _com_escrita text[];
  _funcoes text[];
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Somente administrador da plataforma pode ver a exposicao de visitante'
      USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(array_agg(c.relname ORDER BY c.relname), '{}')
    INTO _legiveis
    FROM pg_class c
   WHERE c.relnamespace = 'public'::regnamespace
     AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
     AND has_table_privilege('anon', c.oid, 'SELECT');

  SELECT coalesce(array_agg(c.relname ORDER BY c.relname), '{}')
    INTO _com_escrita
    FROM pg_class c
   WHERE c.relnamespace = 'public'::regnamespace
     AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
     AND (has_table_privilege('anon', c.oid, 'INSERT')
       OR has_table_privilege('anon', c.oid, 'UPDATE')
       OR has_table_privilege('anon', c.oid, 'DELETE')
       OR has_table_privilege('anon', c.oid, 'TRUNCATE'));

  SELECT coalesce(array_agg(p.proname ORDER BY p.proname), '{}')
    INTO _funcoes
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND has_function_privilege('anon', p.oid, 'EXECUTE');

  RETURN jsonb_build_object(
    'verificado_em', now(),
    'tabelas_legiveis', coalesce(array_length(_legiveis, 1), 0),
    'tabelas_legiveis_nomes', to_jsonb(_legiveis[1:50]),
    'tabelas_com_escrita', coalesce(array_length(_com_escrita, 1), 0),
    'tabelas_com_escrita_nomes', to_jsonb(_com_escrita[1:50]),
    'funcoes_publicas', to_jsonb(_funcoes)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.exposicao_de_visitante() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.exposicao_de_visitante() TO authenticated, service_role;

COMMENT ON FUNCTION public.exposicao_de_visitante() IS
  'Resumo dos privilegios de anon em public (A-016), para o cartao "Visitante sem login" do painel de seguranca. So admin de plataforma; nao devolve dado de cliente.';

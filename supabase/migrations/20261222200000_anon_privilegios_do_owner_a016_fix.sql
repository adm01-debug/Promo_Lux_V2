-- =============================================================================
-- A-016 (correcao): `anon` sem privilegio em `public`, inclusive em objeto novo
-- -----------------------------------------------------------------------------
-- 20261217230500_visitante_sem_leitura_em_public_a016.sql e a lista cirurgica
-- de 20261222120000_anon_sem_leitura_em_tabela_sensivel.sql nao surtiram efeito
-- no alvo: medido na imagem de replay (485 migrations aplicadas, A-016 presente
-- no historico), `anon` ainda tinha SELECT em 147 tabelas e 12 views de
-- `public`, e os DEFAULT PRIVILEGES do schema seguiam concedendo tudo a `anon`.
--
-- Causa raiz: `ALTER DEFAULT PRIVILEGES` e o `REVOKE ... ON ALL TABLES` de um
-- schema so alcancam o que o papel que executa as migrations criou. As
-- migrations rodam como `postgres`, mas `public` pertence a
-- `pg_database_owner` (na pratica `supabase_admin`) e os objetos nascem por
-- esse papel. As revogacoes ficavam registradas no default ACL do `postgres` e
-- o default ACL do dono seguia intacto - por isso toda migration nova
-- reabria a leitura.
--
-- Correcao: mesma revogacao, desta vez FOR ROLE <dono do schema>, detectado em
-- tempo de execucao (nao ha nome fixo entre hospedado e local). O efeito foi
-- medido em Postgres 17 descartavel: depois do ALTER, tabela nova nasce com
-- has_table_privilege('anon', ..., 'SELECT') = false.
--
-- Nada e concedido a `authenticated` nem a `service_role`; as 4 RPCs publicas
-- continuam com EXECUTE para `anon` (privilegio de funcao, A-016 mantem).
-- =============================================================================

DO $fix$
DECLARE
  _owner name;
BEGIN
  SELECT pg_get_userbyid(nspowner) INTO _owner
  FROM pg_namespace WHERE nspname = 'public';

  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM anon',
    _owner);
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon',
    _owner);
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon',
    _owner);
END
$fix$;

-- Trava retroativa no que ja existe, e nao so no que nascer.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;

-- Leitura de visitante so pelas RPCs publicas.
GRANT EXECUTE ON FUNCTION public.get_public_status()       TO anon;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(integer) TO anon;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO anon;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO anon;

-- -----------------------------------------------------------------------------
-- Funcoes: mesmo defeito de dono. As 42 funcoes internas com EXECUTE para `anon`
-- (medido no replay: workflow_run_aguardando, audit_stream_*, admin_*) nasceram
-- pelo default ACL do dono do schema, que a 20261204220000 so revogou para
-- `postgres`. Default fechado FOR ROLE <dono> + trava retroativa; a lista de
-- abertura continua sendo exatamente as 4 RPCs publicas concedidas acima.
-- -----------------------------------------------------------------------------
DO $fixfunc$
DECLARE
  _owner name;
BEGIN
  SELECT pg_get_userbyid(nspowner) INTO _owner
  FROM pg_namespace WHERE nspname = 'public';

  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon',
    _owner);
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role',
    _owner);
END
$fixfunc$;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon;

GRANT EXECUTE ON FUNCTION public.get_public_status()       TO anon;
GRANT EXECUTE ON FUNCTION public.get_public_uptime(integer) TO anon;
GRANT EXECUTE ON FUNCTION public.get_survey_by_token(text) TO anon;
GRANT EXECUTE ON FUNCTION public.submit_survey_response(text, integer, text) TO anon;

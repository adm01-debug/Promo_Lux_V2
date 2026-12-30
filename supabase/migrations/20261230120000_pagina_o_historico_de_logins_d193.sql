-- =============================================================================
-- D193: o historico de login agora e guardado para sempre, entao a tela precisa
-- paginar. Antes a leitura devolvia as 200 ultimas linhas do periodo e o resto
-- ficava invisivel; com anos de historico isso viraria "so aparecem os de hoje".
--
-- Decisao do dono (26/12): nada de expurgo. A tabela `login_attempts` continua
-- sem rotina que apaga (a migration 20261223190000 ja nasceu sem expurgo e nao
-- existe `cron.job` que a toque). Esta migration so ACRESCENTA a pagina.
--
-- Por que a pagina e nova funcao e nao mais um parametro:
--   * o parametro `_limite` e posicional (4o); somar `_deslocamento` no fim
--     quebraria chamadas antigas com erro de funcao inexistente;
--   * as permissoes deste arquivo estao declaradas na assinatura da nova funcao,
--     entao o conferente enxerga a checagem. `read_login_attempts` continua
--     existindo, intacta, porque funcao de producao nao pode sumir.
--
-- Orcamento de tempo: o teto de 2 s protege a tela de uma varredura longa (o
-- painel fica na aba de monitoramento). Estourou = erro claro, nunca lista vazia
-- disfarcada de "ninguem tentou entrar neste periodo".
-- =============================================================================
-- Volta: docs/plano-execucao-2026-12-25/rollback/D193_volta.sql

CREATE OR REPLACE FUNCTION public.read_login_attempts_pagina(
  _org_id uuid,
  _horas integer DEFAULT 168,
  _resultado text DEFAULT NULL,
  _limite integer DEFAULT 50,
  _deslocamento integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  criado_em timestamptz,
  ultima_em timestamptz,
  email text,
  conta_existe boolean,
  ip text,
  user_agent text,
  metodo text,
  resultado text,
  repeticoes integer,
  total_sucesso bigint,
  total_falha bigint,
  total_bloqueado bigint,
  total_linhas bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
SET statement_timeout = '2s'
AS $$
DECLARE
  v_plataforma boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode ler tentativas de login' USING ERRCODE = '42501';
  END IF;
  v_plataforma := public.has_role(auth.uid(), 'admin'::public.app_role);

  RETURN QUERY
  WITH visiveis AS (
    SELECT a.*
      FROM public.login_attempts a
     WHERE a.created_at >= now() - make_interval(hours => least(greatest(coalesce(_horas, 168), 1), 8760))
       AND (
         EXISTS (SELECT 1 FROM public.organization_members m
                  WHERE m.organization_id = _org_id AND m.user_id = a.user_id)
         OR (v_plataforma AND NOT EXISTS (
              SELECT 1 FROM public.organization_members m WHERE m.user_id = a.user_id))
       )
  ), filtradas AS (
    SELECT v.* FROM visiveis v
     WHERE _resultado IS NULL OR v.resultado = _resultado
  ), contagem AS (
    SELECT count(*) AS n FROM filtradas
  ), totais AS (
    SELECT count(*) FILTER (WHERE v.resultado = 'sucesso') AS s,
           count(*) FILTER (WHERE v.resultado = 'falha') AS f,
           count(*) FILTER (WHERE v.resultado = 'bloqueado') AS b
      FROM visiveis v
  )
  SELECT f.id, f.created_at, f.ultima_em, f.email, f.user_id IS NOT NULL,
         f.ip, f.user_agent, f.metodo, f.resultado, f.repeticoes,
         t.s AS total_sucesso, t.f AS total_falha, t.b AS total_bloqueado,
         (SELECT c.n FROM contagem c) AS total_linhas
    FROM filtradas f CROSS JOIN totais t
   ORDER BY f.created_at DESC, f.id
   LIMIT least(greatest(coalesce(_limite, 50), 1), 200)
  OFFSET greatest(coalesce(_deslocamento, 0), 0);
END;
$$;

COMMENT ON FUNCTION public.read_login_attempts_pagina(uuid, integer, text, integer, integer) IS
  'D193: uma pagina do historico de login visivel ao admin da organizacao, com os totais do periodo e o total de linhas do filtro.';
REVOKE ALL ON FUNCTION public.read_login_attempts_pagina(uuid, integer, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.read_login_attempts_pagina(uuid, integer, text, integer, integer) TO authenticated;

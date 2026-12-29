-- E193 / ordem do dono (26/12/2026): o histórico de tentativas de login é
-- guardado para sempre. Como não há prazo de limpeza, a tela precisa paginar
-- em vez de mostrar só o início do período.
--
-- `read_login_attempts` ganha o parâmetro `_deslocamento`, com padrão zero, para
-- que as chamadas antigas continuem funcionando. Os totais do período continuam
-- sendo calculados sobre TODAS as linhas do período, não apenas sobre a página:
-- o resumo no topo da tela não pode mudar quando a pessoa carrega mais linhas.

-- A assinatura antiga só existe porque a nova acrescenta um parâmetro com
-- padrão; sem removê-la o Postgres criaria uma sobrecarga ambígua.
DROP FUNCTION IF EXISTS public.read_login_attempts(uuid, integer, text, integer);

CREATE OR REPLACE FUNCTION public.read_login_attempts(
  _org_id uuid,
  _horas integer DEFAULT 168,
  _resultado text DEFAULT NULL,
  _limite integer DEFAULT 200,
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
  total_bloqueado bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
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
  ), totais AS (
    SELECT count(*) FILTER (WHERE v.resultado = 'sucesso') AS s,
           count(*) FILTER (WHERE v.resultado = 'falha') AS f,
           count(*) FILTER (WHERE v.resultado = 'bloqueado') AS b
      FROM visiveis v
  )
  SELECT v.id, v.created_at, v.ultima_em, v.email, v.user_id IS NOT NULL,
         v.ip, v.user_agent, v.metodo, v.resultado, v.repeticoes, t.s, t.f, t.b
    FROM visiveis v CROSS JOIN totais t
   WHERE _resultado IS NULL OR v.resultado = _resultado
   ORDER BY v.created_at DESC, v.id
   LIMIT least(greatest(coalesce(_limite, 200), 1), 500)
  OFFSET greatest(coalesce(_deslocamento, 0), 0);
END;
$$;

COMMENT ON FUNCTION public.read_login_attempts(uuid, integer, text, integer, integer) IS
  'Tentativas de login visiveis ao admin da organizacao, com totais do periodo. Paginado por _deslocamento; historico guardado sem prazo de limpeza (decisao do dono de 26/12/2026).';
REVOKE ALL ON FUNCTION public.read_login_attempts(uuid, integer, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.read_login_attempts(uuid, integer, text, integer, integer) TO authenticated;

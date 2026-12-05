-- Item 59 de docs/auditoria-planejado/08-reverificacao-2026-12-05.md
--
-- `src/lib/reportarErro.ts` envia o erro nao tratado do navegador para a edge
-- `error-report`, que grava em `client_error_reports` com service_role. A
-- tabela so tinha policy "Servico interno apenas": o erro era coletado, mas
-- nenhum administrador conseguia ver que ele existia -- coletor sem leitor.
--
-- Esta migration da o leitor. O acesso e por RPC (nao por policy) porque a
-- leitura precisa agregar por `fingerprint` e mascarar IP, e porque a regra de
-- papel tem que ser conferida no servidor, nao na tela.

-- Resumo por impressao digital: um erro que repete 500 vezes aparece uma vez,
-- com a contagem e a ultima ocorrencia. E o que o administrador precisa ver.
CREATE OR REPLACE FUNCTION public.read_client_error_summary(
  _org_id uuid,
  _horas integer DEFAULT 168,
  _limite integer DEFAULT 100
)
RETURNS TABLE (
  fingerprint text,
  origem text,
  message text,
  ocorrencias bigint,
  ultima_em timestamptz,
  primeira_em timestamptz,
  orgs_afetadas bigint,
  usuarios_afetados bigint,
  ultima_url text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode ler os erros do cliente' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(r.fingerprint, md5(COALESCE(r.message, ''))) AS fingerprint,
    COALESCE(r.origem, 'desconhecida')::text                     AS origem,
    (array_agg(r.message ORDER BY r.ocorrido_em DESC))[1]        AS message,
    count(*)                                                     AS ocorrencias,
    max(r.ocorrido_em)                                           AS ultima_em,
    min(r.ocorrido_em)                                           AS primeira_em,
    count(DISTINCT r.organization_id)                            AS orgs_afetadas,
    count(DISTINCT r.actor_id)                                   AS usuarios_afetados,
    (array_agg(r.url ORDER BY r.ocorrido_em DESC))[1]            AS ultima_url
  FROM public.client_error_reports r
  WHERE r.ocorrido_em >= now() - make_interval(hours => GREATEST(COALESCE(_horas, 168), 1))
    AND (r.organization_id = _org_id OR r.organization_id IS NULL)
  GROUP BY COALESCE(r.fingerprint, md5(COALESCE(r.message, ''))), COALESCE(r.origem, 'desconhecida')
  ORDER BY count(*) DESC, max(r.ocorrido_em) DESC
  LIMIT GREATEST(COALESCE(_limite, 100), 1);
END;
$$;

REVOKE ALL ON FUNCTION public.read_client_error_summary(uuid, integer, integer) FROM public;
REVOKE ALL ON FUNCTION public.read_client_error_summary(uuid, integer, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.read_client_error_summary(uuid, integer, integer) TO authenticated;

COMMENT ON FUNCTION public.read_client_error_summary(uuid, integer, integer) IS
  'Item 59 (reverificacao 2026-12-05): leitor admin do coletor client_error_reports, agregado por fingerprint.';

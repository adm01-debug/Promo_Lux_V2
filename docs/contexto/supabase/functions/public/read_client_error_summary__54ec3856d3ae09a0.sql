CREATE OR REPLACE FUNCTION public.read_client_error_summary(_org_id uuid, _horas integer DEFAULT 168, _limite integer DEFAULT 100)
 RETURNS TABLE(fingerprint text, origem text, message text, ocorrencias bigint, ultima_em timestamp with time zone, primeira_em timestamp with time zone, orgs_afetadas bigint, usuarios_afetados bigint, ultima_url text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

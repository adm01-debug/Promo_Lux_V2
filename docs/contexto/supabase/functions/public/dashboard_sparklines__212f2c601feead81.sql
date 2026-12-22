CREATE OR REPLACE FUNCTION public.dashboard_sparklines(p_org_id uuid, p_dias integer DEFAULT 7)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _dias integer := least(greatest(coalesce(p_dias, 7), 2), 31);
  _resultado jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.is_org_member(p_org_id, auth.uid()) THEN
    RAISE EXCEPTION 'sem acesso a esta organizacao' USING ERRCODE = '42501';
  END IF;

  WITH dias AS (
    -- Fim de cada dia no fuso do negocio, do mais antigo ao de hoje.
    SELECT
      d::date AS dia,
      -- `::timestamp` e obrigatorio: `date AT TIME ZONE` faria o Postgres
      -- converter a data para timestamptz no fuso da sessao (UTC) e devolver um
      -- timestamp sem fuso, deslocando a virada do dia em 3 horas.
      ((d::date + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo') AS fim
    FROM generate_series(
      ((now() AT TIME ZONE 'America/Sao_Paulo')::date - (_dias - 1)),
      ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
      interval '1 day'
    ) AS d
  )
  SELECT jsonb_build_object(
    'dias', (SELECT jsonb_agg(dia ORDER BY dia) FROM dias),
    'companies', (
      SELECT jsonb_agg(total ORDER BY dia)
      FROM (
        SELECT
          dias.dia,
          (
            SELECT count(*)
            FROM public.companies c
            WHERE c.organization_id = p_org_id
              AND c.created_at < dias.fim
              AND (c.deleted_at IS NULL OR c.deleted_at >= dias.fim)
          ) AS total
        FROM dias
      ) s
    ),
    'integrations', (
      SELECT jsonb_agg(total ORDER BY dia)
      FROM (
        SELECT
          dias.dia,
          (
            SELECT count(*)
            FROM public.api_keys k
            WHERE k.organization_id = p_org_id
              AND k.created_at < dias.fim
              AND (k.deleted_at IS NULL OR k.deleted_at >= dias.fim)
          )
          +
          (
            SELECT count(*)
            FROM public.webhooks w
            WHERE w.organization_id = p_org_id
              AND w.created_at < dias.fim
              AND (w.deleted_at IS NULL OR w.deleted_at >= dias.fim)
          ) AS total
        FROM dias
      ) s
    )
  )
  INTO _resultado;

  RETURN _resultado;
END;
$function$

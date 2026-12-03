CREATE OR REPLACE FUNCTION public.list_next_best_actions(_org_id uuid, _limit integer DEFAULT 50, _include_dismissed boolean DEFAULT false)
 RETURNS TABLE(id uuid, deal_id uuid, deal_title text, deal_value numeric, stage_name text, stakeholder_id uuid, stakeholder_name text, stakeholder_email text, stakeholder_phone text, stakeholder_linkedin text, action_type text, channel text, priority integer, reason text, days_since_contact integer, win_probability integer, suggested_at timestamp with time zone, dismissed_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.is_org_member(_org_id, v_uid) THEN
    RAISE EXCEPTION 'usuario nao pertence a organizacao' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    n.id, n.deal_id, d.title, d.value, ds.name,
    n.stakeholder_id, s.full_name, s.email, s.phone, s.linkedin_url,
    n.action_type, n.channel, n.priority, n.reason,
    n.days_since_contact, n.win_probability, n.suggested_at, n.dismissed_at
  FROM public.next_best_actions n
  JOIN public.deals d ON d.id = n.deal_id
  LEFT JOIN public.deal_stages ds ON ds.id = d.stage_id
  LEFT JOIN public.stakeholders s ON s.id = n.stakeholder_id
  WHERE n.organization_id = _org_id
    AND (_include_dismissed OR n.dismissed_at IS NULL)
  ORDER BY n.dismissed_at NULLS FIRST, n.priority DESC, n.suggested_at DESC
  LIMIT greatest(1, least(coalesce(_limit, 50), 500));
END;
$function$

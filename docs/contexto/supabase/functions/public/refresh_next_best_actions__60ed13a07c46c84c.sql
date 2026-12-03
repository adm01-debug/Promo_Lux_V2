CREATE OR REPLACE FUNCTION public.refresh_next_best_actions(_org_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer := 0;
  r record;
  v_rec jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.is_org_member(_org_id, v_uid) THEN
    RAISE EXCEPTION 'usuario nao pertence a organizacao' USING ERRCODE = '42501';
  END IF;

  FOR r IN
    SELECT
      d.id AS deal_id,
      d.organization_id,
      d.stakeholder_id,
      s.email IS NOT NULL AND length(trim(s.email)) > 0 AS has_email,
      s.phone IS NOT NULL AND length(trim(s.phone)) > 0 AS has_phone,
      s.linkedin_url IS NOT NULL AND length(trim(s.linkedin_url)) > 0 AS has_linkedin,
      (SELECT max(a.created_at) FROM public.deal_activities a WHERE a.deal_id = d.id) AS last_touch,
      p.win_probability
    FROM public.deals d
    LEFT JOIN public.stakeholders s ON s.id = d.stakeholder_id
    LEFT JOIN public.deal_predictions p ON p.deal_id = d.id
    WHERE d.organization_id = _org_id
      AND d.deleted_at IS NULL
      AND d.closed_at IS NULL
  LOOP
    v_rec := public.nba_recommend(
      CASE WHEN r.last_touch IS NULL THEN NULL
           ELSE floor(extract(epoch FROM (now() - r.last_touch)) / 86400)::integer
      END,
      r.win_probability,
      r.has_email, r.has_phone, r.has_linkedin
    );

    INSERT INTO public.next_best_actions (
      organization_id, deal_id, stakeholder_id,
      action_type, channel, priority, reason,
      days_since_contact, win_probability, suggested_at
    ) VALUES (
      r.organization_id, r.deal_id, r.stakeholder_id,
      v_rec->>'action_type', v_rec->>'channel', (v_rec->>'priority')::integer, v_rec->>'reason',
      CASE WHEN r.last_touch IS NULL THEN NULL
           ELSE floor(extract(epoch FROM (now() - r.last_touch)) / 86400)::integer
      END,
      r.win_probability,
      now()
    )
    ON CONFLICT ON CONSTRAINT next_best_actions_deal_unique
    DO UPDATE SET
      stakeholder_id = EXCLUDED.stakeholder_id,
      action_type = EXCLUDED.action_type,
      channel = EXCLUDED.channel,
      priority = EXCLUDED.priority,
      reason = EXCLUDED.reason,
      days_since_contact = EXCLUDED.days_since_contact,
      win_probability = EXCLUDED.win_probability,
      suggested_at = now(),
      updated_at = now()
    WHERE public.next_best_actions.dismissed_at IS NULL;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$

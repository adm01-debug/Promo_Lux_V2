CREATE OR REPLACE FUNCTION public.campaign_ab_stats(_campaign_id uuid)
 RETURNS TABLE(variant text, recipients bigint, sent bigint, opened bigint, clicked bigint, replied bigint, bounced bigint, open_rate numeric, click_rate numeric, reply_rate numeric, p_value numeric, lift_pct numeric, is_significant boolean, is_winner boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_campaign public.campaigns;
  v_metric   text;
  v_top      text;
  v_best     record;
  v_stats    record;
BEGIN
  SELECT * INTO v_campaign FROM public.campaigns WHERE id = _campaign_id;
  IF NOT FOUND OR NOT public.is_org_member(v_campaign.organization_id, auth.uid()) THEN
    RETURN;  -- sem membership: nenhuma linha (nao vaza existencia da campanha)
  END IF;

  v_metric := COALESCE(v_campaign.ab_winner_metric, 'reply');

  -- Variante lider pela metrica (mesmo criterio de decide_ab_winner).
  SELECT s.variant INTO v_top
  FROM (
    SELECT
      COALESCE(r.variant, 'A') AS variant,
      count(*) FILTER (WHERE r.sent_at IS NOT NULL)     AS sent,
      count(*) FILTER (WHERE r.open_count > 0)          AS opened,
      count(*) FILTER (WHERE r.click_count > 0)         AS clicked,
      count(*) FILTER (WHERE r.replied_at IS NOT NULL)  AS replied
    FROM public.campaign_recipients r
    WHERE r.campaign_id = _campaign_id
    GROUP BY COALESCE(r.variant, 'A')
  ) s
  ORDER BY
    CASE v_metric
      WHEN 'open'  THEN s.opened::numeric  / NULLIF(s.sent, 0)
      WHEN 'click' THEN s.clicked::numeric / NULLIF(s.sent, 0)
      ELSE              s.replied::numeric / NULLIF(s.sent, 0)
    END DESC NULLS LAST,
    s.sent DESC,
    s.variant ASC
  LIMIT 1;

  -- Linha de referencia para o teste: a lider (se houver >1 variante).
  SELECT * INTO v_best
  FROM (
    SELECT
      COALESCE(r.variant, 'A') AS variant,
      count(*) FILTER (WHERE r.sent_at IS NOT NULL)     AS sent,
      count(*) FILTER (WHERE r.open_count > 0)          AS opened,
      count(*) FILTER (WHERE r.click_count > 0)         AS clicked,
      count(*) FILTER (WHERE r.replied_at IS NOT NULL)  AS replied
    FROM public.campaign_recipients r
    WHERE r.campaign_id = _campaign_id
    GROUP BY COALESCE(r.variant, 'A')
  ) best
  WHERE best.variant = v_top;

  FOR v_stats IN
    SELECT
      COALESCE(r.variant, 'A') AS variant,
      count(*)::bigint AS recipients,
      count(*) FILTER (WHERE r.sent_at IS NOT NULL)::bigint    AS sent,
      count(*) FILTER (WHERE r.open_count > 0)::bigint         AS opened,
      count(*) FILTER (WHERE r.click_count > 0)::bigint        AS clicked,
      count(*) FILTER (WHERE r.replied_at IS NOT NULL)::bigint AS replied,
      count(*) FILTER (WHERE r.bounced_at IS NOT NULL)::bigint AS bounced
    FROM public.campaign_recipients r
    WHERE r.campaign_id = _campaign_id
    GROUP BY COALESCE(r.variant, 'A')
    ORDER BY COALESCE(r.variant, 'A')
  LOOP
    variant     := v_stats.variant;
    recipients  := v_stats.recipients;
    sent        := v_stats.sent;
    opened      := v_stats.opened;
    clicked     := v_stats.clicked;
    replied     := v_stats.replied;
    bounced     := v_stats.bounced;
    open_rate   := ROUND(100.0 * v_stats.opened  / NULLIF(v_stats.sent, 0), 1);
    click_rate  := ROUND(100.0 * v_stats.clicked / NULLIF(v_stats.sent, 0), 1);
    reply_rate  := ROUND(100.0 * v_stats.replied / NULLIF(v_stats.sent, 0), 1);

    IF v_best.variant IS NULL OR v_stats.variant = v_best.variant THEN
      p_value        := NULL;
      lift_pct       := 0;
      is_significant := false;
    ELSE
      SELECT t.p_value, t.lift_pct, t.is_significant
        INTO p_value, lift_pct, is_significant
      FROM public.ab_two_proportion_test(
        CASE v_metric
          WHEN 'open'  THEN v_best.opened
          WHEN 'click' THEN v_best.clicked
          ELSE              v_best.replied
        END,
        v_best.sent,
        CASE v_metric
          WHEN 'open'  THEN v_stats.opened
          WHEN 'click' THEN v_stats.clicked
          ELSE              v_stats.replied
        END,
        v_stats.sent
      ) t;
    END IF;

    is_winner := (v_campaign.ab_winner_variant IS NOT NULL
                  AND v_stats.variant = v_campaign.ab_winner_variant);

    RETURN NEXT;
  END LOOP;
END;
$function$

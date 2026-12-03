CREATE OR REPLACE FUNCTION public.decide_ab_winner(_campaign_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_campaign        public.campaigns;
  v_min             integer;
  v_variant_count   integer;
  v_metric          text;
  v_best            record;
  v_row             record;
  v_second          record;
  v_test            record;
BEGIN
  SELECT * INTO v_campaign FROM public.campaigns WHERE id = _campaign_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Isolamento: service_role (auth.uid() NULL) OU membro da organizacao.
  IF auth.uid() IS NOT NULL
     AND NOT public.is_org_member(v_campaign.organization_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado a campanha' USING ERRCODE = '42501';
  END IF;

  -- Ja decidido ou teste automatico desligado.
  IF v_campaign.ab_winner_variant IS NOT NULL OR NOT v_campaign.ab_test_enabled THEN
    RETURN v_campaign.ab_winner_variant;
  END IF;

  v_min    := GREATEST(COALESCE(v_campaign.ab_min_sample, 20), 1);
  v_metric := COALESCE(v_campaign.ab_winner_metric, 'reply');

  SELECT count(DISTINCT variant) INTO v_variant_count
  FROM public.campaign_recipients
  WHERE campaign_id = _campaign_id AND variant IS NOT NULL;
  IF v_variant_count < 2 THEN
    RETURN NULL;
  END IF;

  -- Toda variante usada precisa ter atingido a amostra minima de envios.
  IF EXISTS (
    SELECT 1 FROM public.campaign_recipients
    WHERE campaign_id = _campaign_id AND variant IS NOT NULL
    GROUP BY variant
    HAVING count(*) FILTER (WHERE sent_at IS NOT NULL) < v_min
  ) THEN
    RETURN NULL;
  END IF;

  -- Melhor e segunda melhor variante pela metrica configurada.
  -- CTE nao sobrevive entre comandos separados, entao vem num unico FOR.
  FOR v_row IN
    WITH agg AS (
      SELECT
        variant,
        count(*) FILTER (WHERE sent_at IS NOT NULL)     AS sent,
        count(*) FILTER (WHERE open_count > 0)          AS opened,
        count(*) FILTER (WHERE click_count > 0)         AS clicked,
        count(*) FILTER (WHERE replied_at IS NOT NULL)  AS replied
      FROM public.campaign_recipients
      WHERE campaign_id = _campaign_id AND variant IS NOT NULL
      GROUP BY variant
    ),
    scored AS (
      SELECT
        variant, sent, opened, clicked, replied,
        CASE v_metric
          WHEN 'open'  THEN opened::numeric  / NULLIF(sent, 0)
          WHEN 'click' THEN clicked::numeric / NULLIF(sent, 0)
          ELSE              replied::numeric / NULLIF(sent, 0)
        END AS rate,
        ROW_NUMBER() OVER (
          ORDER BY
            CASE v_metric
              WHEN 'open'  THEN opened::numeric  / NULLIF(sent, 0)
              WHEN 'click' THEN clicked::numeric / NULLIF(sent, 0)
              ELSE              replied::numeric / NULLIF(sent, 0)
            END DESC NULLS LAST,
            sent DESC,
            variant ASC
        ) AS rn
      FROM agg
    )
    SELECT * FROM scored WHERE rn <= 2 ORDER BY rn
  LOOP
    IF v_row.rn = 1 THEN v_best := v_row;
    ELSIF v_row.rn = 2 THEN v_second := v_row;
    END IF;
  END LOOP;

  IF v_best IS NULL OR v_second IS NULL THEN
    RETURN NULL;
  END IF;
  IF v_best.variant IS NULL OR v_second.variant IS NULL THEN
    RETURN NULL;
  END IF;
  IF v_best.rate IS NULL OR v_second.rate IS NULL THEN
    RETURN NULL;
  END IF;
  IF v_best.rate <= v_second.rate THEN
    RETURN NULL;  -- empate exato: nao ha vencedora
  END IF;

  -- Teste de significancia entre as duas melhores.
  -- Base do teste = segunda colocada; assim lift_pct expressa o ganho
  -- do vencedor sobre a alternativa (positivo = melhor).
  SELECT * INTO v_test FROM public.ab_two_proportion_test(
    CASE v_metric
      WHEN 'open'  THEN v_second.opened
      WHEN 'click' THEN v_second.clicked
      ELSE              v_second.replied
    END,
    v_second.sent,
    CASE v_metric
      WHEN 'open'  THEN v_best.opened
      WHEN 'click' THEN v_best.clicked
      ELSE              v_best.replied
    END,
    v_best.sent
  );

  IF v_test.p_value IS NULL OR v_test.p_value > (1 - v_campaign.ab_min_confidence) THEN
    -- Sem evidencia estatistica suficiente: mantem o split rodando.
    RETURN NULL;
  END IF;

  UPDATE public.campaigns
  SET ab_winner_variant    = v_best.variant,
      ab_winner_decided_at = now(),
      ab_winner_p_value    = v_test.p_value,
      ab_winner_lift       = v_test.lift_pct,
      ab_winner_reason     = format(
        'significancia: %s vs %s na metrica %s (p=%s, lift=%s%%, n=%s/%s)',
        v_best.variant, v_second.variant, v_metric,
        v_test.p_value, COALESCE(v_test.lift_pct::text, 'n/d'),
        v_best.sent, v_second.sent
      )
  WHERE id = _campaign_id;

  RETURN v_best.variant;
END;
$function$

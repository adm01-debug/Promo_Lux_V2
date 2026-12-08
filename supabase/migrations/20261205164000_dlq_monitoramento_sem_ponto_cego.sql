-- Tres problemas no monitoramento da fila morta (DLQ):
--
-- 1) `evaluate_dlq_alerts` gravava o "snapshot" assim:
--        INSERT INTO dlq_health_snapshots (...) SELECT ... WHERE FALSE;
--    O `WHERE FALSE` faz a linha nunca ser inserida. Alem disso as colunas
--    `pending_critical` e `consecutive` nem existem em dlq_health_snapshots
--    (existem em dlq_alert_history). A funcao nao tem nenhum chamador no
--    codigo: o alerta real hoje e feito pela edge `dlq-alerts`, que captura o
--    snapshot pelas RPC `capture_*_dlq_health_snapshots` e avalia por
--    `dlq_alert_settings`. O trecho morto confundia a leitura e sugeria que a
--    funcao ainda era o caminho de alerta. Removido.
--
-- 2) `capture_dlq_health_snapshots` so olha `scrape_dead_letter`, e agrupa por
--    organizacao. Com a fila de scrape vazia a tabela fica permanentemente
--    sem linha, e `dlq_health_trend` (que alimenta o grafico de saude) nao tem
--    serie temporal nenhuma. A coluna `queue_kind` existe justamente para
--    separar as filas, mas a funcao nunca a preenche. Agora grava as 3 filas
--    (`scrape`, `web`, `instagram`) com queue_kind, e tambem quando a fila esta
--    vazia -- serie de zero e informacao, ausencia de linha nao e.
--
-- 3) Dois crons rodavam a mesma funcao: `capture-dlq-health-hourly` (hourly) e
--    `round18-capture-dlq-snapshots-10m` (a cada 10 min). Na virada da hora as
--    duas rodavam no mesmo segundo, gravando o mesmo ponto duas vezes. Fica a
--    de 10 minutos (mais granular) e a horaria e removida.

CREATE OR REPLACE FUNCTION public.capture_dlq_health_snapshots()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  -- service_role (auth.uid() NULL) passa; caso contrario exige papel admin.
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Acesso negado: requer papel de administrador';
  END IF;

  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items,
    replayed_items, oldest_pending_age_secs
  )
  WITH filas AS (
    SELECT 'scrape'::text AS kind, d.organization_id, d.replayed_at, d.failed_at
    FROM public.scrape_dead_letter d
    UNION ALL
    SELECT 'web', w.organization_id, w.replayed_at, w.failed_at
    FROM public.web_scrape_dead_letter w
    UNION ALL
    -- A DLQ do Instagram nao tem replayed_at/failed_at: usa first_seen_at como
    -- referencia de idade e conta tudo como pendente (a tabela so guarda o que
    -- ainda nao foi resolvido; o resolvido vai para instagram_scrape_results).
    SELECT 'instagram', i.organization_id, NULL::timestamptz, i.first_seen_at
    FROM public.instagram_scrape_dead_letter i
  ), agregado AS (
    SELECT
      f.kind,
      f.organization_id,
      count(*)::bigint AS total_items,
      count(*) FILTER (WHERE f.replayed_at IS NULL)::bigint AS pending_items,
      count(*) FILTER (WHERE f.replayed_at IS NOT NULL)::bigint AS replayed_items,
      COALESCE(
        EXTRACT(EPOCH FROM (
          now() - min(f.failed_at) FILTER (WHERE f.replayed_at IS NULL)
        )),
        0
      )::numeric AS oldest_pending_age_secs
    FROM filas f
    GROUP BY f.kind, f.organization_id
  )
  SELECT
    a.organization_id,
    a.kind,
    a.total_items,
    a.pending_items,
    a.replayed_items,
    a.oldest_pending_age_secs
  FROM agregado a
  JOIN public.organizations o ON o.id = a.organization_id;

  -- Grava o zero explicito: toda organizacao recebe uma linha por fila,
  -- mesmo sem nenhum item morto, para que a serie temporal nao tenha buracos.
  INSERT INTO public.dlq_health_snapshots (
    organization_id, queue_kind, total_items, pending_items,
    replayed_items, oldest_pending_age_secs
  )
  SELECT o.id, k.kind, 0, 0, 0, 0
  FROM public.organizations o
  CROSS JOIN (VALUES ('scrape'), ('web'), ('instagram')) AS k(kind)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.dlq_health_snapshots s
    WHERE s.organization_id = o.id
      AND s.queue_kind = k.kind
      AND s.captured_at >= now() - interval '1 second'
  );

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

-- O trecho `INSERT ... SELECT ... WHERE FALSE` nao inseria nada: a funcao so
-- avalia e registra historico de alerta. Se executada, deve fazer apenas isso.
CREATE OR REPLACE FUNCTION public.evaluate_dlq_alerts(
  _pending_critical integer DEFAULT 100,
  _consecutive integer DEFAULT 3,
  _cooldown_hours integer DEFAULT 6
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_org uuid; v_pc integer; v_cons integer; v_cd integer; v_enabled boolean;
  v_recent integer; v_pending bigint; v_last timestamptz; v_admin uuid;
  v_notified integer; v_alerts integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  FOR v_org IN
    SELECT DISTINCT organization_id FROM public.dlq_health_snapshots
    WHERE captured_at >= now() - interval '24 hours'
  LOOP
    SELECT s.pending_critical, s.consecutive, s.cooldown_hours, s.enabled
      INTO v_pc, v_cons, v_cd, v_enabled
      FROM public.dlq_alert_settings s WHERE s.organization_id = v_org;
    v_pc := COALESCE(v_pc, _pending_critical);
    v_cons := COALESCE(v_cons, _consecutive);
    v_cd := COALESCE(v_cd, _cooldown_hours);
    v_enabled := COALESCE(v_enabled, true);
    IF NOT v_enabled THEN CONTINUE; END IF;

    SELECT count(*) FILTER (WHERE pending_items >= GREATEST(v_pc, 1)), max(pending_items)
      INTO v_recent, v_pending
      FROM (
        SELECT pending_items FROM public.dlq_health_snapshots
        WHERE organization_id = v_org ORDER BY captured_at DESC LIMIT GREATEST(v_cons, 1)
      ) s;
    IF v_recent < GREATEST(v_cons, 1) THEN CONTINUE; END IF;

    SELECT max(created_at) INTO v_last FROM public.notifications
    WHERE type = 'system' AND metadata->>'kind' = 'dlq_critical'
      AND (metadata->>'organization_id')::uuid = v_org;
    IF v_last IS NOT NULL AND v_last > now() - make_interval(hours => GREATEST(v_cd, 1)) THEN
      CONTINUE;
    END IF;

    v_notified := 0;
    FOR v_admin IN
      SELECT om.user_id FROM public.organization_members om
      WHERE om.organization_id = v_org AND om.role = 'admin'
    LOOP
      INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
      VALUES (v_admin, v_org, 'system', 'DLQ em nivel critico',
        format('Fila DLQ com %s itens pendentes.', v_pending),
        jsonb_build_object(
          'kind', 'dlq_critical', 'organization_id', v_org,
          'pending_items', v_pending, 'consecutive', GREATEST(v_cons, 1)
        ));
      v_notified := v_notified + 1;
      v_alerts := v_alerts + 1;
    END LOOP;

    INSERT INTO public.dlq_alert_history (
      organization_id, pending_items, pending_critical, consecutive, admins_notified
    ) VALUES (v_org, v_pending, v_pc, GREATEST(v_cons, 1), v_notified);
  END LOOP;

  RETURN v_alerts;
END;
$function$;

-- Cron duplicado: as duas gravavam o mesmo ponto na virada da hora.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobid = 109) THEN
    PERFORM cron.unschedule(109);
  END IF;
END
$$;

-- Nenhuma organizacao tinha configuracao de alerta, e a edge `dlq-alerts` so
-- avalia fila que aparece em dlq_alert_settings: o alerta automatico nunca
-- disparava. Habilita as 3 filas com o comportamento padrao para quem ainda
-- nao tem linha.
INSERT INTO public.dlq_alert_settings (organization_id, queue_kind, enabled, pending_critical, consecutive, cooldown_hours)
SELECT o.id, k.kind, true, 100, 3, 6
FROM public.organizations o
CROSS JOIN (VALUES ('scrape'), ('web'), ('instagram')) AS k(kind)
WHERE NOT EXISTS (
  SELECT 1 FROM public.dlq_alert_settings s
  WHERE s.organization_id = o.id AND s.queue_kind = k.kind
);

-- ---------------------------------------------------------------------------
-- Etapa 172 (G17-4) — a fila morta do Instagram passa a gerar alerta
-- ---------------------------------------------------------------------------
-- `dlq-alerts` so avaliava 'scrape' e 'web'. Duas coisas impediam o Instagram
-- de entrar, mesmo com a lista de tipos corrigida na edge function:
--
--   1. o discriminador `queue_kind` nas quatro tabelas de DLQ/advisories foi
--      criado com CHECK (queue_kind IN ('scrape','web')) na migration
--      20260722104240 — gravar 'instagram' viola a restricao;
--   2. nao existia snapshotter da DLQ do Instagram, e `dlq-alerts` avalia
--      `dlq_health_snapshots`, nao a tabela de dead letter.
--
-- Aqui: (a) amplia os CHECK para incluir 'instagram'; (b) cria
-- `capture_instagram_dlq_health_snapshots()` espelhando a versao web; (c) cria
-- a linha de configuracao de alerta 'instagram' para as organizacoes que ja
-- tem alerta de 'scrape' ligado, copiando os mesmos limites — sem isso a
-- avaliacao da fila do Instagram nao encontraria configuracao nenhuma e
-- continuaria silenciosa.
--
-- `instagram_scrape_dead_letter` nao tem `replayed_at` nem `failed_at`
-- (20260723105701:75-88): o replay APAGA a linha (20261126200000:183), entao
-- todo item presente e pendente e a idade vem de `first_seen_at`.
-- ---------------------------------------------------------------------------

-- (a) CHECK de queue_kind: 'scrape' | 'web' | 'instagram'
DO $$
DECLARE
  v_table text;
  v_con   text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'dlq_health_snapshots',
    'dlq_alert_history',
    'dlq_alert_settings',
    'retry_policy_advisories'
  ]
  LOOP
    -- Remove o CHECK existente qualquer que seja o nome gerado pelo Postgres.
    FOR v_con IN
      SELECT c.conname
      FROM pg_constraint c
      WHERE c.conrelid = format('public.%I', v_table)::regclass
        AND c.contype = 'c'
        AND pg_get_constraintdef(c.oid) ILIKE '%queue_kind%'
    LOOP
      EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT %I', v_table, v_con);
    END LOOP;

    EXECUTE format(
      'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (queue_kind IN (''scrape'',''web'',''instagram''))',
      v_table, v_table || '_queue_kind_check'
    );
  END LOOP;
END $$;

-- (b) Snapshotter da DLQ do Instagram (espelha capture_web_dlq_health_snapshots,
--     inclusive o JOIN com organizations que a 20261124010000 introduziu para
--     uma org orfa nao abortar o snapshot de todas as outras).
CREATE OR REPLACE FUNCTION public.capture_instagram_dlq_health_snapshots()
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
    organization_id, queue_kind, total_items, pending_items, replayed_items, oldest_pending_age_secs
  )
  SELECT
    d.organization_id,
    'instagram'::text,
    count(*)::bigint,
    count(*)::bigint,
    0::bigint,
    COALESCE(EXTRACT(EPOCH FROM (now() - min(d.first_seen_at))), 0)::numeric
  FROM public.instagram_scrape_dead_letter d
  JOIN public.organizations o ON o.id = d.organization_id
  GROUP BY d.organization_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

REVOKE ALL ON FUNCTION public.capture_instagram_dlq_health_snapshots() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.capture_instagram_dlq_health_snapshots() TO service_role;

-- (c) Configuracao de alerta 'instagram' espelhando a de 'scrape' ja existente.
INSERT INTO public.dlq_alert_settings (
  organization_id, queue_kind, pending_critical, consecutive, cooldown_hours, enabled
)
SELECT s.organization_id, 'instagram', s.pending_critical, s.consecutive, s.cooldown_hours, s.enabled
FROM public.dlq_alert_settings s
WHERE s.queue_kind = 'scrape'
ON CONFLICT (organization_id, queue_kind) DO NOTHING;

-- Etapa 101 (achado G29-1): preenche closed_at dos negocios ja fechados.
--
-- Depende da etapa 100 (20261130050000_deals_closed_at_automatico.sql): a partir
-- dela so negocios NOVOS ganham data. Todo o historico continua sem closed_at,
-- entao ranking, metas, previsao e proxima melhor acao seguem mostrando zero
-- para o passado.
--
-- Fonte da data: updated_at. created_at colocaria o fechamento ANTES da
-- negociacao, como o plano alerta. updated_at e a ultima movimentacao conhecida
-- e portanto a melhor aproximacao disponivel -- e uma aproximacao, nao a data
-- real do fechamento.
--
-- Em lotes (CTE com LIMIT) para nao travar tabela grande num deploy.
-- Registra em deal_activities o que foi alterado, para o preenchimento ser
-- auditavel e distinguivel de um fechamento real.

DO $$
DECLARE
  v_pendentes integer;
  v_lote      integer := 5000;
  v_afetados  integer := 0;
  v_total     integer := 0;
BEGIN
  SELECT count(*) INTO v_pendentes
  FROM public.deals d
  JOIN public.deal_stages s ON s.id = d.stage_id
  WHERE s.type IN ('won','lost') AND d.closed_at IS NULL;

  RAISE NOTICE 'etapa 101: % negocios fechados sem closed_at antes do preenchimento', v_pendentes;

  IF v_pendentes = 0 THEN
    RAISE NOTICE 'etapa 101: nada a preencher';
    RETURN;
  END IF;

  LOOP
    WITH alvo AS (
      SELECT d.id, d.user_id, d.updated_at
      FROM public.deals d
      JOIN public.deal_stages s ON s.id = d.stage_id
      WHERE s.type IN ('won','lost') AND d.closed_at IS NULL
      ORDER BY d.updated_at
      LIMIT v_lote
    ), marcados AS (
      UPDATE public.deals d
      SET closed_at = COALESCE(a.updated_at, now())
      FROM alvo a
      WHERE d.id = a.id
      RETURNING d.id, d.user_id, d.closed_at
    ), registrados AS (
      INSERT INTO public.deal_activities (user_id, deal_id, type, title, content, metadata)
      SELECT m.user_id, m.id, 'system', 'Data de fechamento preenchida',
             'Preenchida automaticamente a partir da ultima movimentacao (etapa 101). Aproximacao, nao a data real do fechamento.',
             jsonb_build_object('origem','backfill_etapa_101','closed_at', m.closed_at)
      FROM marcados m
      RETURNING 1
    )
    SELECT count(*) INTO v_afetados FROM registrados;

    v_total := v_total + v_afetados;
    EXIT WHEN v_afetados = 0;
  END LOOP;

  RAISE NOTICE 'etapa 101: % negocios preenchidos', v_total;
END
$$;
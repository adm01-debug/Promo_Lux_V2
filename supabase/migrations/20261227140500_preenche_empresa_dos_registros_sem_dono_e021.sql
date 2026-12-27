-- E021 (A-024): preenche a empresa nas linhas antigas que ficaram sem ela.
--
-- Primeiro pelo registro-pai, que sempre tem empresa: nota do contato, previsao
-- do negocio e exportacao da raspagem. Onde nao ha pai, pelo dono da linha, so
-- quando nao ha o que adivinhar (regra da E053): um unico vinculo (contando os
-- removidos) ativo, ou o dono da empresa. A tela apaga o vinculo de quem sai da
-- empresa, entao quem tem na trilha de auditoria vinculo com outra tambem fica
-- de fora. Os demais casos continuam nulos.
-- lusha_dm_search_history ja foi preenchida pela 20261227134006.
--
-- Relatorio agendado sem empresa nao era enviado. Ao ganhar empresa ele fica
-- pausado (active = false), para nenhum e-mail sair sem o dono religar.
--
-- Os ids preenchidos saem no log (NOTICE). Volta atras, por tabela:
--   UPDATE public.<tabela> SET organization_id = NULL WHERE id IN (<ids>);

DO $$
DECLARE
  _passo record;
  _ids text;
  _n integer;
BEGIN
  FOR _passo IN
    SELECT * FROM (VALUES
      ('lead_scores', $q$
        UPDATE public.lead_scores t SET organization_id = s.organization_id
          FROM public.stakeholders s
         WHERE s.id = t.stakeholder_id AND t.organization_id IS NULL
        RETURNING t.id$q$),
      ('deal_predictions', $q$
        UPDATE public.deal_predictions t SET organization_id = d.organization_id
          FROM public.deals d
         WHERE d.id = t.deal_id AND t.organization_id IS NULL
        RETURNING t.id$q$),
      -- file_url fora do padrao faria a regra NOT VALID recusar a atualizacao.
      ('job_exports', $q$
        UPDATE public.job_exports t SET organization_id = j.organization_id
          FROM public.scrape_jobs j
         WHERE j.id = t.job_id AND t.organization_id IS NULL
           AND (t.file_url IS NULL
                OR t.file_url = t.user_id::text || '/' || t.job_id::text || '/' || t.id::text || '.csv')
        RETURNING t.id$q$),
      ('automation_alerts', $q$
        UPDATE public.automation_alerts t SET organization_id = v.organization_id
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND t.organization_id IS NULL
        RETURNING t.id$q$),
      ('bulk_imports', $q$
        UPDATE public.bulk_imports t SET organization_id = v.organization_id
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND t.organization_id IS NULL
        RETURNING t.id$q$),
      -- Um layout por usuario, empresa e painel: preenche so o mais recente e
      -- so quando a empresa ainda nao tem um.
      ('dashboard_layouts', $q$
        UPDATE public.dashboard_layouts t SET organization_id = v.organization_id
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND t.organization_id IS NULL
           AND t.id = (SELECT x.id FROM public.dashboard_layouts x
                        WHERE x.user_id = t.user_id AND x.dashboard_key = t.dashboard_key
                          AND x.organization_id IS NULL
                        ORDER BY x.updated_at DESC, x.id LIMIT 1)
           AND NOT EXISTS (SELECT 1 FROM public.dashboard_layouts y
                            WHERE y.user_id = t.user_id AND y.dashboard_key = t.dashboard_key
                              AND y.organization_id = v.organization_id)
        RETURNING t.id$q$),
      ('scheduled_reports', $q$
        UPDATE public.scheduled_reports t SET organization_id = v.organization_id, active = false
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND t.organization_id IS NULL
        RETURNING t.id$q$)
    ) AS p(tabela, comando)
  LOOP
    BEGIN
      EXECUTE format($f$
        WITH vinculo_atual AS (
          SELECT m.user_id, (array_agg(m.organization_id))[1] AS organization_id
            FROM public.organization_members m
            JOIN public.organizations o ON o.id = m.organization_id
           GROUP BY m.user_id
          HAVING count(*) = 1
             AND bool_and((m.deleted_at IS NULL AND m.scim_active) OR o.owner_id = m.user_id)
        ), vinculo_unico AS (
          SELECT v.user_id, v.organization_id
            FROM vinculo_atual v
           WHERE NOT EXISTS (
             SELECT 1 FROM public.audit_logs a
              CROSS JOIN LATERAL (VALUES (a.old_data), (a.new_data)) AS d(linha)
              WHERE a.table_name = 'organization_members'
                AND d.linha->>'user_id' = v.user_id::text
                AND d.linha->>'organization_id' <> v.organization_id::text)
        ), feitas AS (%s)
        SELECT count(*), string_agg(id::text, ',') FROM feitas
      $f$, _passo.comando) INTO _n, _ids;
      IF _n > 0 THEN
        RAISE NOTICE 'E021: % % linha(s) preenchida(s): %', _passo.tabela, _n, _ids;
      END IF;

      EXECUTE format('SELECT count(*) FROM public.%I WHERE organization_id IS NULL', _passo.tabela)
         INTO _n;
      IF _n > 0 THEN
        RAISE WARNING 'E021: % ainda tem % linha(s) sem empresa', _passo.tabela, _n;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'E021: % nao preenchida (%)', _passo.tabela, SQLERRM;
    END;
  END LOOP;
END;
$$;

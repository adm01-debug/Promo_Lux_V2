-- Desfazer da E021 (20261227140500): devolve NULL na empresa das linhas que a migration preencheu.
--
-- Como a E021 so troca NULL por um valor e nunca sobrescreve, o desfazer localiza as linhas com
-- exatamente as mesmas tres regras da migration (pai, vinculo unico sem historico com outra empresa
-- e, em dashboard_layouts, o mais recente por painel). Nada de apagar linha: so volta a coluna.
-- scheduled_reports tambem volta a active = true, porque a E021 pausou essas linhas.
\set ON_ERROR_STOP on
BEGIN;
DO $g$
DECLARE
  _passo record;
  _n integer;
BEGIN
  FOR _passo IN
    SELECT * FROM (VALUES
      ('lead_scores', 'stakeholder', $q$
        UPDATE public.lead_scores t SET organization_id = NULL
          FROM public.stakeholders s
         WHERE s.id = t.stakeholder_id AND s.organization_id = t.organization_id
        RETURNING t.id$q$),
      ('deal_predictions', 'deal', $q$
        UPDATE public.deal_predictions t SET organization_id = NULL
          FROM public.deals d
         WHERE d.id = t.deal_id AND d.organization_id = t.organization_id
        RETURNING t.id$q$),
      ('job_exports', 'raspagem', $q$
        UPDATE public.job_exports t SET organization_id = NULL
          FROM public.scrape_jobs j
         WHERE j.id = t.job_id AND j.organization_id = t.organization_id
        RETURNING t.id$q$),
      ('automation_alerts', 'dono', $q$
        UPDATE public.automation_alerts t SET organization_id = NULL
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND v.organization_id = t.organization_id
        RETURNING t.id$q$),
      ('bulk_imports', 'dono', $q$
        UPDATE public.bulk_imports t SET organization_id = NULL
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND v.organization_id = t.organization_id
        RETURNING t.id$q$),
      ('dashboard_layouts', 'dono', $q$
        UPDATE public.dashboard_layouts t SET organization_id = NULL
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND v.organization_id = t.organization_id
           AND t.id = (SELECT x.id FROM public.dashboard_layouts x
                        WHERE x.user_id = t.user_id AND x.dashboard_key = t.dashboard_key
                          AND x.organization_id = v.organization_id
                        ORDER BY x.updated_at DESC, x.id LIMIT 1)
        RETURNING t.id$q$),
      ('scheduled_reports', 'dono', $q$
        UPDATE public.scheduled_reports t SET organization_id = NULL, active = true
          FROM vinculo_unico v
         WHERE v.user_id = t.user_id AND v.organization_id = t.organization_id
        RETURNING t.id$q$)
    ) AS p(tabela, regra, comando)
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
        SELECT count(*) FROM feitas
      $f$, _passo.comando) INTO _n;
      IF _n > 0 THEN
        RAISE NOTICE 'desfazer E021: % % linha(s) voltaram a ficar sem empresa', _passo.tabela, _n;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'desfazer E021: % nao revertida (%)', _passo.tabela, SQLERRM;
    END;
  END LOOP;
END;
$g$;
COMMIT;

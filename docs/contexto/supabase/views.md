# Views


## public.consentimento_atual (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.consent_records |
| populada | n/a |
| comentário | Estado vigente do consentimento por titular × finalidade: a linha é o evento mais recente de consent_records. security_invoker respeita a RLS da tabela base. |


```sql
SELECT DISTINCT ON (organization_id, (lower(subject_email)), finalidade) organization_id,
    lower(subject_email) AS subject_email,
    finalidade,
    status,
    base_legal,
    origem,
    evidencia,
    company_id,
    stakeholder_id,
    created_at AS decidido_em,
    created_by
   FROM consent_records
  ORDER BY organization_id, (lower(subject_email)), finalidade, created_at DESC, id DESC;
```

## public.deal_lost_reason_stats (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.deal_lost_reasons, public.deal_stages, public.deals |
| populada | n/a |
| comentário | Contagem e valor perdido por motivo; base do painel de análise de perdas. |


```sql
SELECT d.organization_id,
    r.id AS lost_reason_id,
    r.label,
    r.category,
    count(*)::integer AS deal_count,
    COALESCE(sum(d.value), 0::numeric) AS total_value
   FROM deals d
     JOIN deal_lost_reasons r ON r.id = d.lost_reason_id
     JOIN deal_stages s ON s.id = d.stage_id AND s.type = 'lost'::text
  GROUP BY d.organization_id, r.id, r.label, r.category;
```

## public.email_template_stats (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.email_templates |
| populada | n/a |
| comentário | Resumo de uso dos modelos de e-mail por categoria: quantos existem, quantos foram usados, total de usos e o ultimo uso. |


```sql
SELECT organization_id,
    category,
    count(*)::integer AS templates,
    count(*) FILTER (WHERE usage_count > 0)::integer AS usados,
    COALESCE(sum(usage_count), 0::bigint)::integer AS usos_totais,
    max(last_used_at) AS ultimo_uso
   FROM email_templates t
  WHERE deleted_at IS NULL
  GROUP BY organization_id, category;
```

## public.oracle_v2_health (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.automation_execution_logs |
| populada | n/a |
| comentário | Saude do Oraculo nas ultimas 24h por fonte: eventos, erros, sucessos, taxa de sucesso e o ultimo evento. |


```sql
SELECT organization_id,
    source,
    count(*) FILTER (WHERE created_at >= (now() - '24:00:00'::interval)) AS events_24h,
    count(*) FILTER (WHERE status = 'error'::text AND created_at >= (now() - '24:00:00'::interval)) AS errors_24h,
    count(*) FILTER (WHERE status = 'success'::text AND created_at >= (now() - '24:00:00'::interval)) AS success_24h,
    round(100.0 * count(*) FILTER (WHERE status = 'success'::text AND created_at >= (now() - '24:00:00'::interval))::numeric / NULLIF(count(*) FILTER (WHERE created_at >= (now() - '24:00:00'::interval)), 0)::numeric, 2) AS success_rate_pct,
    max(created_at) AS last_event_at
   FROM automation_execution_logs
  WHERE source = ANY (ARRAY['oracle-search-decisors'::text, 'oracle-enrich-contact'::text, 'oracle-cookies-preflight'::text])
  GROUP BY organization_id, source;
```

## public.org_leaderboard (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | não |
| opções |  |
| depende de | public.companies, public.deal_activities, public.deal_stages, public.deals, public.organization_members, public.profiles |
| populada | n/a |
| comentário | Ranking mensal por membro. Executa como dono (precisa de profiles para o nome) e filtra as linhas pela organizacao de quem consulta, via is_org_member. |


```sql
SELECT organization_id,
    user_id,
    full_name,
    month_start,
    won_deals,
    won_value,
    activities,
    new_companies,
    score_value,
    won_value_by_currency
   FROM ( WITH months AS (
                 SELECT DISTINCT date_trunc('month'::text, d.closed_at)::date AS month_start,
                    d.organization_id
                   FROM deals d
                  WHERE d.closed_at IS NOT NULL AND d.deleted_at IS NULL
                UNION
                 SELECT DISTINCT date_trunc('month'::text, ac_1.created_at)::date AS date_trunc,
                    ac_1.organization_id
                   FROM deal_activities ac_1
                ), base AS (
                 SELECT m.organization_id,
                    m.month_start,
                    om.user_id,
                    pr.full_name
                   FROM months m
                     JOIN organization_members om ON om.organization_id = m.organization_id
                     LEFT JOIN profiles pr ON pr.id = om.user_id
                )
         SELECT b.organization_id,
            b.user_id,
            b.full_name,
            b.month_start,
            COALESCE(w.won_deals, 0::numeric) AS won_deals,
            COALESCE(w.won_value, 0::numeric) AS won_value,
            COALESCE(ac.activities, 0::numeric) AS activities,
            COALESCE(co.new_companies, 0::numeric) AS new_companies,
            COALESCE(w.won_value, 0::numeric) * 1.0 AS score_value,
            COALESCE(w.won_value_by_currency, '[]'::jsonb) AS won_value_by_currency
           FROM base b
             LEFT JOIN LATERAL ( SELECT count(*)::numeric AS won_deals,
                    COALESCE(sum(d.value), 0::numeric) AS won_value,
                    ( SELECT COALESCE(jsonb_agg(jsonb_build_object('currency', m.currency, 'total', m.total) ORDER BY m.total DESC), '[]'::jsonb) AS "coalesce"
                           FROM ( SELECT COALESCE(NULLIF(upper(btrim(d2.currency)), ''::text), 'BRL'::text) AS currency,
                                    sum(d2.value) AS total
                                   FROM deals d2
                                     JOIN deal_stages s2 ON s2.id = d2.stage_id AND s2.type = 'won'::text
                                  WHERE d2.organization_id = b.organization_id AND d2.user_id = b.user_id AND d2.deleted_at IS NULL AND d2.closed_at >= b.month_start AND d2.closed_at < (b.month_start + '1 mon'::interval)
                                  GROUP BY (COALESCE(NULLIF(upper(btrim(d2.currency)), ''::text), 'BRL'::text))) m) AS won_value_by_currency
                   FROM deals d
                     JOIN deal_stages s ON s.id = d.stage_id AND s.type = 'won'::text
                  WHERE d.organization_id = b.organization_id AND d.user_id = b.user_id AND d.deleted_at IS NULL AND d.closed_at >= b.month_start AND d.closed_at < (b.month_start + '1 mon'::interval)) w ON true
             LEFT JOIN LATERAL ( SELECT count(*)::numeric AS activities
                   FROM deal_activities a
                  WHERE a.organization_id = b.organization_id AND a.user_id = b.user_id AND a.created_at >= b.month_start AND a.created_at < (b.month_start + '1 mon'::interval)) ac ON true
             LEFT JOIN LATERAL ( SELECT count(*)::numeric AS new_companies
                   FROM companies c
                  WHERE c.organization_id = b.organization_id AND c.user_id = b.user_id AND c.created_at >= b.month_start AND c.created_at < (b.month_start + '1 mon'::interval)) co ON true) q
  WHERE is_org_member(organization_id, auth.uid());
```

## public.sales_goal_progress (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | não |
| opções |  |
| depende de | public.companies, public.deal_activities, public.deal_stages, public.deals, public.sales_goals |
| populada | n/a |
| comentário | Progresso das metas de venda. Executa como dono (precisa de profiles para o nome) e filtra as linhas pela organizacao de quem consulta, via is_org_member. |


```sql
SELECT goal_id,
    organization_id,
    owner_id,
    period,
    period_start,
    metric,
    target,
    achieved,
    pct,
    achieved_by_currency
   FROM ( SELECT g.id AS goal_id,
            g.organization_id,
            g.owner_id,
            g.period,
            g.period_start,
            g.metric,
            g.target,
                CASE g.metric
                    WHEN 'won_value'::text THEN COALESCE(w.total_value, 0::numeric)
                    WHEN 'won_deals'::text THEN COALESCE(w.deal_count, 0::numeric)
                    WHEN 'activities'::text THEN COALESCE(a.activity_count, 0::numeric)
                    WHEN 'new_companies'::text THEN COALESCE(c.company_count, 0::numeric)
                    ELSE 0::numeric
                END AS achieved,
                CASE
                    WHEN g.target > 0::numeric THEN round(
                    CASE g.metric
                        WHEN 'won_value'::text THEN COALESCE(w.total_value, 0::numeric)
                        WHEN 'won_deals'::text THEN COALESCE(w.deal_count, 0::numeric)
                        WHEN 'activities'::text THEN COALESCE(a.activity_count, 0::numeric)
                        WHEN 'new_companies'::text THEN COALESCE(c.company_count, 0::numeric)
                        ELSE 0::numeric
                    END / g.target * 100::numeric, 1)
                    ELSE 0::numeric
                END AS pct,
            COALESCE(by_cur.totals, '[]'::jsonb) AS achieved_by_currency
           FROM sales_goals g
             LEFT JOIN LATERAL ( SELECT count(*)::numeric AS deal_count,
                    COALESCE(sum(d.value), 0::numeric) AS total_value
                   FROM deals d
                     JOIN deal_stages s ON s.id = d.stage_id AND s.type = 'won'::text
                  WHERE d.organization_id = g.organization_id AND d.deleted_at IS NULL AND (g.owner_id IS NULL OR d.user_id = g.owner_id) AND d.closed_at >= g.period_start AND d.closed_at < (g.period_start +
                        CASE g.period
                            WHEN 'month'::text THEN '1 mon'::interval
                            WHEN 'quarter'::text THEN '3 mons'::interval
                            ELSE '1 year'::interval
                        END)) w ON g.metric = ANY (ARRAY['won_value'::text, 'won_deals'::text])
             LEFT JOIN LATERAL ( SELECT count(*)::numeric AS activity_count
                   FROM deal_activities ac
                  WHERE ac.organization_id = g.organization_id AND (g.owner_id IS NULL OR ac.user_id = g.owner_id) AND ac.created_at >= g.period_start AND ac.created_at < (g.period_start +
                        CASE g.period
                            WHEN 'month'::text THEN '1 mon'::interval
                            WHEN 'quarter'::text THEN '3 mons'::interval
                            ELSE '1 year'::interval
                        END)) a ON g.metric = 'activities'::text
             LEFT JOIN LATERAL ( SELECT count(*)::numeric AS company_count
                   FROM companies co
                  WHERE co.organization_id = g.organization_id AND (g.owner_id IS NULL OR co.user_id = g.owner_id) AND co.created_at >= g.period_start AND co.created_at < (g.period_start +
                        CASE g.period
                            WHEN 'month'::text THEN '1 mon'::interval
                            WHEN 'quarter'::text THEN '3 mons'::interval
                            ELSE '1 year'::interval
                        END)) c ON g.metric = 'new_companies'::text
             LEFT JOIN LATERAL ( SELECT jsonb_agg(jsonb_build_object('currency', m.currency, 'total', m.total) ORDER BY m.total DESC) AS totals
                   FROM ( SELECT COALESCE(NULLIF(upper(btrim(d.currency)), ''::text), 'BRL'::text) AS currency,
                            sum(d.value) AS total
                           FROM deals d
                             JOIN deal_stages s ON s.id = d.stage_id AND s.type = 'won'::text
                          WHERE d.organization_id = g.organization_id AND d.deleted_at IS NULL AND (g.owner_id IS NULL OR d.user_id = g.owner_id) AND d.closed_at >= g.period_start AND d.closed_at < (g.period_start +
                                CASE g.period
                                    WHEN 'month'::text THEN '1 mon'::interval
                                    WHEN 'quarter'::text THEN '3 mons'::interval
                                    ELSE '1 year'::interval
                                END)
                          GROUP BY (COALESCE(NULLIF(upper(btrim(d.currency)), ''::text), 'BRL'::text))) m) by_cur ON g.metric = 'won_value'::text) q
  WHERE is_org_member(organization_id, auth.uid());
```

## public.sales_goals_detailed (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | não |
| opções |  |
| depende de | public.profiles, public.sales_goal_progress, public.sales_goals |
| populada | n/a |
| comentário | Meta de vendas com o realizado ja calculado: alvo, atingido, percentual e o nome do responsavel. Executa como dono (precisa de profiles para o nome); as linhas saem de sales_goal_progress, que filtra pela organizacao de quem consulta, via is_org_member. |


```sql
SELECT p.goal_id,
    p.organization_id,
    p.owner_id,
    p.period,
    p.period_start,
    p.metric,
    p.target,
    p.achieved,
    p.pct,
    pr.full_name AS owner_name,
    g.created_at,
    g.updated_at,
    p.achieved_by_currency
   FROM sales_goal_progress p
     JOIN sales_goals g ON g.id = p.goal_id
     LEFT JOIN profiles pr ON pr.id = p.owner_id;
```

## public.satisfaction_stats (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.satisfaction_responses, public.satisfaction_surveys |
| populada | n/a |
| comentário | NPS oficial (promotores - detratores) e CSAT normalizado, somente respostas concluidas. |


```sql
SELECT s.id AS survey_id,
    s.organization_id,
    s.name,
    s.kind,
    s.scale_max,
    s.active,
    count(r.id) FILTER (WHERE r.responded_at IS NOT NULL) AS responses,
    round(avg(r.score) FILTER (WHERE r.responded_at IS NOT NULL), 2) AS avg_score,
    count(r.id) FILTER (WHERE r.responded_at IS NOT NULL AND r.score >= 9) AS promoters,
    count(r.id) FILTER (WHERE r.responded_at IS NOT NULL AND r.score >= 7 AND r.score <= 8) AS passives,
    count(r.id) FILTER (WHERE r.responded_at IS NOT NULL AND r.score <= 6) AS detractors,
    count(r.id) FILTER (WHERE r.responded_at IS NULL) AS pending,
        CASE
            WHEN count(r.id) FILTER (WHERE r.responded_at IS NOT NULL) = 0 THEN NULL::numeric
            WHEN s.kind = 'nps'::text THEN round((count(r.id) FILTER (WHERE r.responded_at IS NOT NULL AND r.score >= 9) - count(r.id) FILTER (WHERE r.responded_at IS NOT NULL AND r.score <= 6))::numeric / count(r.id) FILTER (WHERE r.responded_at IS NOT NULL)::numeric * 100::numeric, 1)
            ELSE round(avg(r.score) FILTER (WHERE r.responded_at IS NOT NULL) / NULLIF(s.scale_max, 0)::numeric * 100::numeric, 1)
        END AS score_index
   FROM satisfaction_surveys s
     LEFT JOIN satisfaction_responses r ON r.survey_id = s.id
  GROUP BY s.id, s.organization_id, s.name, s.kind, s.scale_max, s.active;
```

## public.v_extensions_audit (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de |  |
| populada | n/a |
| comentário | Auditoria de extensões PostgreSQL. Identifica candidatas à migração para o schema extensions. Consultar antes de executar migração de extensões. ADR-009. |


```sql
SELECT e.extname AS extension_name,
    n.nspname AS "current_schema",
    e.extversion AS version,
        CASE n.nspname
            WHEN 'public'::name THEN '??  Em public - candidata � migra��o para extensions'::text
            WHEN 'extensions'::name THEN '?  J� no schema correto'::text
            ELSE '??  Outro schema - OK'::text
        END AS status,
        CASE e.extname
            WHEN 'uuid-ossp'::name THEN '?? CR�TICO: n�o mover sem atualizar SET search_path em todas as fun��es SECURITY DEFINER'::text
            WHEN 'pg_trgm'::name THEN '?? Mov�vel: verificar �ndices GIN/GIST existentes antes'::text
            WHEN 'unaccent'::name THEN '?? Mov�vel: sem efeitos colaterais esperados'::text
            WHEN 'pgcrypto'::name THEN '?? Mov�vel: verificar chamadas a crypt(), digest()'::text
            WHEN 'pg_cron'::name THEN '?? CR�TICO: n�o mover - cron roda como postgres superuser'::text
            ELSE '?? Avaliar individualmente'::text
        END AS migration_risk
   FROM pg_extension e
     JOIN pg_namespace n ON e.extnamespace = n.oid
  ORDER BY (
        CASE n.nspname
            WHEN 'public'::name THEN 0
            ELSE 1
        END), e.extname;
```

## public.v_lusha_cache_stats (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.lusha_contacts |
| populada | n/a |
| comentário | Aproveitamento do cache do Oraculo: contatos com e-mail e telefone, acertos de cache, pendentes, erros e idade media dos dados. |


```sql
SELECT organization_id,
    count(*) AS total_contacts,
    count(*) FILTER (WHERE has_email) AS with_email,
    count(*) FILTER (WHERE has_phone) AS with_phone,
    count(*) FILTER (WHERE last_enriched_at IS NOT NULL AND last_enriched_at > (now() - ((COALESCE(data_freshness_ttl, 90) || ' days'::text)::interval)) AND (enrichment_status <> ALL (ARRAY['pending_enrichment'::text, 'pending'::text, 'error'::text, 'error_lusha'::text, 'skipped'::text, 'cancelled'::text])) AND (has_email = true OR has_phone = true)) AS cache_eligible_hits,
    count(*) FILTER (WHERE enrichment_status = 'pending_enrichment'::text) AS pending,
    count(*) FILTER (WHERE enrichment_status ~~ 'error%'::text) AS errors,
    count(*) FILTER (WHERE is_duplicate = true) AS duplicates,
    count(*) FILTER (WHERE bitrix_contact_id IS NOT NULL) AS pushed_to_bitrix,
    round(avg(data_freshness_ttl)) AS avg_ttl_days,
    max(last_enriched_at) AS most_recent_enrichment,
    min(last_enriched_at) AS oldest_enrichment
   FROM lusha_contacts
  GROUP BY organization_id;
```

## public.v_lux_enrichment_health (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | public.lusha_contacts |
| populada | n/a |
| comentário | Saude do enriquecimento de contatos: enriquecidos, pendentes, com erro, duplicados e taxa de preenchimento de e-mail e telefone. |


```sql
WITH stats AS (
         SELECT lusha_contacts.organization_id,
            count(*) AS total_contacts,
            count(*) FILTER (WHERE lusha_contacts.enrichment_status = 'enriched'::text) AS cnt_enriched,
            count(*) FILTER (WHERE lusha_contacts.enrichment_status = 'pending_enrichment'::text) AS cnt_pending,
            count(*) FILTER (WHERE lusha_contacts.enrichment_status = 'pushing_bitrix'::text) AS cnt_pushing_bitrix,
            count(*) FILTER (WHERE lusha_contacts.enrichment_status = 'error_bitrix'::text) AS cnt_error_bitrix,
            count(*) FILTER (WHERE lusha_contacts.enrichment_status <> ALL (ARRAY['enriched'::text, 'pending_enrichment'::text, 'pushing_bitrix'::text, 'error_bitrix'::text])) AS cnt_other_status,
            count(*) FILTER (WHERE lusha_contacts.is_duplicate = true) AS duplicates,
            count(*) FILTER (WHERE lusha_contacts.has_email = true) AS with_email,
            count(*) FILTER (WHERE lusha_contacts.has_phone = true) AS with_phone,
            count(*) FILTER (WHERE lusha_contacts.last_enriched_at > (now() - '90 days'::interval) AND lusha_contacts.linkedin_url IS NOT NULL AND btrim(lusha_contacts.linkedin_url) <> ''::text) AS cache_eligible_90d,
            count(*) FILTER (WHERE lusha_contacts.last_recheck_at IS NOT NULL) AS cache_hits_recorded,
            count(*) FILTER (WHERE lusha_contacts.bitrix_contact_id IS NOT NULL) AS synced_to_bitrix,
            max(lusha_contacts.created_at) AS newest_contact_at,
            max(lusha_contacts.last_enriched_at) AS last_enrichment_at,
            round(avg(lusha_contacts.enrichment_attempts), 2) AS avg_api_attempts,
            sum(lusha_contacts.enrichment_attempts) AS total_api_calls
           FROM lusha_contacts
          GROUP BY lusha_contacts.organization_id
        )
 SELECT organization_id,
    total_contacts,
    cnt_enriched,
    cnt_pending,
    cnt_pushing_bitrix,
    cnt_error_bitrix,
    cnt_other_status,
    duplicates,
    with_email,
    with_phone,
    cache_eligible_90d,
    cache_hits_recorded,
    synced_to_bitrix,
    newest_contact_at,
    last_enrichment_at,
    avg_api_attempts,
    total_api_calls,
        CASE
            WHEN total_contacts > 0 THEN round(100.0 * cnt_enriched::numeric / total_contacts::numeric, 1)
            ELSE 0::numeric
        END AS enrichment_rate_pct,
        CASE
            WHEN cnt_enriched > 0 THEN round(100.0 * with_email::numeric / cnt_enriched::numeric, 1)
            ELSE 0::numeric
        END AS email_fill_rate_pct,
        CASE
            WHEN cnt_enriched > 0 THEN round(100.0 * with_phone::numeric / cnt_enriched::numeric, 1)
            ELSE 0::numeric
        END AS phone_fill_rate_pct,
        CASE
            WHEN cnt_enriched > 0 THEN round(100.0 * synced_to_bitrix::numeric / cnt_enriched::numeric, 1)
            ELSE 0::numeric
        END AS bitrix_sync_rate_pct,
        CASE
            WHEN cache_eligible_90d > 0 THEN round(100.0 * cache_hits_recorded::numeric / cache_eligible_90d::numeric, 1)
            ELSE 0::numeric
        END AS cache_hit_rate_pct
   FROM stats s;
```

## public.v_sec_definer_anon_grants (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | pg_catalog.pg_roles |
| populada | n/a |
| comentário | Detecta funções SECURITY DEFINER com grant EXECUTE para anon. O conjunto esperado está em scripts/sql/security-definer-allowlist.txt e o CI (scripts/check-anon-grants-view.sh) falha se divergir. ADR-009. |


```sql
SELECT n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS function_args,
    r.rolname AS grantee_role,
    'EXECUTE'::text AS privilege_type,
        CASE
            WHEN r.rolname = 'anon'::name THEN '?? CR�TICO'::text
            WHEN r.rolname = 'authenticated'::name AND p.prosecdef THEN '?? REVISAR'::text
            ELSE '?? OK'::text
        END AS risk_level,
    now() AS checked_at
   FROM pg_proc p
     JOIN pg_namespace n ON p.pronamespace = n.oid
     JOIN pg_auth_members am ON am.roleid = (( SELECT pg_roles.oid
           FROM pg_roles
          WHERE pg_roles.rolname = 'anon'::name))
     JOIN pg_roles r ON r.oid = am.roleid
  WHERE p.prosecdef = true AND n.nspname = 'public'::name AND has_function_privilege('anon'::name, p.oid, 'execute'::text)
  ORDER BY (
        CASE
            WHEN r.rolname = 'anon'::name THEN '?? CR�TICO'::text
            WHEN r.rolname = 'authenticated'::name AND p.prosecdef THEN '?? REVISAR'::text
            ELSE '?? OK'::text
        END), n.nspname, p.proname;
```

-- Item 120 (auditoria QA): somar valores respeitando a moeda.
--
-- `deal_lost_reason_stats` e o dashboard ja ganharam a quebra por moeda
-- (PRs #560 e #559). Faltavam as duas leituras de meta: `sales_goal_progress`
-- (usada por `sales_goals_detailed`, que alimenta a aba de metas) e
-- `org_leaderboard` somavam `deals.value` de todas as moedas e chamavam o
-- resultado de reais. As colunas antigas (`achieved`, `won_value`) ficam com o
-- comportamento anterior para nao quebrar consumidores; a verdade por moeda
-- vem nas colunas novas, no mesmo formato de `CurrencyTotal` em
-- `src/lib/money.ts`.
--
-- Regra de moeda vazia/ausente: `BRL`, igual a `money.ts`.

-- `sales_goal_progress`: colunas antigas preservadas; `achieved_by_currency`
-- entra no fim. Para metricas que nao sao dinheiro a quebra e `[]`.
CREATE OR REPLACE VIEW public.sales_goal_progress AS
 SELECT g.id AS goal_id,
    g.organization_id,
    g.owner_id,
    g.period,
    g.period_start,
    g.metric,
    g.target,
        CASE g.metric
            WHEN 'won_value'::text THEN COALESCE(w.total_value, (0)::numeric)
            WHEN 'won_deals'::text THEN COALESCE(w.deal_count, (0)::numeric)
            WHEN 'activities'::text THEN COALESCE(a.activity_count, (0)::numeric)
            WHEN 'new_companies'::text THEN COALESCE(c.company_count, (0)::numeric)
            ELSE (0)::numeric
        END AS achieved,
        CASE
            WHEN (g.target > (0)::numeric) THEN round(((
            CASE g.metric
                WHEN 'won_value'::text THEN COALESCE(w.total_value, (0)::numeric)
                WHEN 'won_deals'::text THEN COALESCE(w.deal_count, (0)::numeric)
                WHEN 'activities'::text THEN COALESCE(a.activity_count, (0)::numeric)
                WHEN 'new_companies'::text THEN COALESCE(c.company_count, (0)::numeric)
                ELSE (0)::numeric
            END / g.target) * (100)::numeric), 1)
            ELSE (0)::numeric
        END AS pct,
    COALESCE(by_cur.totals, '[]'::jsonb) AS achieved_by_currency
   FROM ((((sales_goals g
     LEFT JOIN LATERAL ( SELECT (count(*))::numeric AS deal_count,
            COALESCE(sum(d.value), (0)::numeric) AS total_value
           FROM (deals d
             JOIN deal_stages s ON (((s.id = d.stage_id) AND (s.type = 'won'::text))))
          WHERE ((d.organization_id = g.organization_id) AND (d.deleted_at IS NULL) AND ((g.owner_id IS NULL) OR (d.user_id = g.owner_id)) AND (d.closed_at >= g.period_start) AND (d.closed_at < (g.period_start +
                CASE g.period
                    WHEN 'month'::text THEN '1 mon'::interval
                    WHEN 'quarter'::text THEN '3 mons'::interval
                    ELSE '1 year'::interval
                END)))) w ON ((g.metric = ANY (ARRAY['won_value'::text, 'won_deals'::text]))))
     LEFT JOIN LATERAL ( SELECT (count(*))::numeric AS activity_count
           FROM deal_activities ac
          WHERE ((ac.organization_id = g.organization_id) AND ((g.owner_id IS NULL) OR (ac.user_id = g.owner_id)) AND (ac.created_at >= g.period_start) AND (ac.created_at < (g.period_start +
                CASE g.period
                    WHEN 'month'::text THEN '1 mon'::interval
                    WHEN 'quarter'::text THEN '3 mons'::interval
                    ELSE '1 year'::interval
                END)))) a ON ((g.metric = 'activities'::text)))
     LEFT JOIN LATERAL ( SELECT (count(*))::numeric AS company_count
           FROM companies co
          WHERE ((co.organization_id = g.organization_id) AND ((g.owner_id IS NULL) OR (co.user_id = g.owner_id)) AND (co.created_at >= g.period_start) AND (co.created_at < (g.period_start +
                CASE g.period
                    WHEN 'month'::text THEN '1 mon'::interval
                    WHEN 'quarter'::text THEN '3 mons'::interval
                    ELSE '1 year'::interval
                END)))) c ON ((g.metric = 'new_companies'::text)))
     LEFT JOIN LATERAL ( SELECT jsonb_agg(jsonb_build_object('currency', m.currency, 'total', m.total) ORDER BY m.total DESC) AS totals
           FROM ( SELECT COALESCE(NULLIF(upper(btrim(d.currency)), ''), 'BRL'::text) AS currency,
                    sum(d.value) AS total
                   FROM (deals d
                     JOIN deal_stages s ON (((s.id = d.stage_id) AND (s.type = 'won'::text))))
                  WHERE ((d.organization_id = g.organization_id) AND (d.deleted_at IS NULL) AND ((g.owner_id IS NULL) OR (d.user_id = g.owner_id)) AND (d.closed_at >= g.period_start) AND (d.closed_at < (g.period_start +
                        CASE g.period
                            WHEN 'month'::text THEN '1 mon'::interval
                            WHEN 'quarter'::text THEN '3 mons'::interval
                            ELSE '1 year'::interval
                        END)))
                  GROUP BY 1) m) by_cur ON ((g.metric = 'won_value'::text)));

-- `sales_goals_detailed` e a leitura da aba de metas: precisa propagar a
-- quebra por moeda (coluna nova no fim).
CREATE OR REPLACE VIEW public.sales_goals_detailed AS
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
   FROM ((sales_goal_progress p
     JOIN sales_goals g ON ((g.id = p.goal_id)))
     LEFT JOIN profiles pr ON ((pr.id = p.owner_id)));

-- Ranking: `won_value` e `score_value` ficam como estavam; a quebra por moeda
-- entra no fim para a tela poder rotular o total certo.
CREATE OR REPLACE VIEW public.org_leaderboard AS
 WITH months AS (
         SELECT DISTINCT (date_trunc('month'::text, d.closed_at))::date AS month_start,
            d.organization_id
           FROM deals d
          WHERE ((d.closed_at IS NOT NULL) AND (d.deleted_at IS NULL))
        UNION
         SELECT DISTINCT (date_trunc('month'::text, ac_1.created_at))::date AS date_trunc,
            ac_1.organization_id
           FROM deal_activities ac_1
        ), base AS (
         SELECT m.organization_id,
            m.month_start,
            om.user_id,
            pr.full_name
           FROM ((months m
             JOIN organization_members om ON ((om.organization_id = m.organization_id)))
             LEFT JOIN profiles pr ON ((pr.id = om.user_id)))
        )
 SELECT b.organization_id,
    b.user_id,
    b.full_name,
    b.month_start,
    COALESCE(w.won_deals, (0)::numeric) AS won_deals,
    COALESCE(w.won_value, (0)::numeric) AS won_value,
    COALESCE(ac.activities, (0)::numeric) AS activities,
    COALESCE(co.new_companies, (0)::numeric) AS new_companies,
    (COALESCE(w.won_value, (0)::numeric) * 1.0) AS score_value,
    COALESCE(w.won_value_by_currency, '[]'::jsonb) AS won_value_by_currency
   FROM (((base b
     LEFT JOIN LATERAL ( SELECT (count(*))::numeric AS won_deals,
            COALESCE(sum(d.value), (0)::numeric) AS won_value,
            ( SELECT COALESCE(jsonb_agg(jsonb_build_object('currency', m.currency, 'total', m.total) ORDER BY m.total DESC), '[]'::jsonb)
                   FROM ( SELECT COALESCE(NULLIF(upper(btrim(d2.currency)), ''::text), 'BRL'::text) AS currency,
                            sum(d2.value) AS total
                           FROM (deals d2
                             JOIN deal_stages s2 ON (((s2.id = d2.stage_id) AND (s2.type = 'won'::text))))
                          WHERE ((d2.organization_id = b.organization_id) AND (d2.user_id = b.user_id) AND (d2.deleted_at IS NULL) AND (d2.closed_at >= b.month_start) AND (d2.closed_at < (b.month_start + '1 mon'::interval)))
                          GROUP BY 1) m) AS won_value_by_currency
           FROM (deals d
             JOIN deal_stages s ON (((s.id = d.stage_id) AND (s.type = 'won'::text))))
          WHERE ((d.organization_id = b.organization_id) AND (d.user_id = b.user_id) AND (d.deleted_at IS NULL) AND (d.closed_at >= b.month_start) AND (d.closed_at < (b.month_start + '1 mon'::interval)))) w ON (true))
     LEFT JOIN LATERAL ( SELECT (count(*))::numeric AS activities
           FROM deal_activities a
          WHERE ((a.organization_id = b.organization_id) AND (a.user_id = b.user_id) AND (a.created_at >= b.month_start) AND (a.created_at < (b.month_start + '1 mon'::interval)))) ac ON (true))
     LEFT JOIN LATERAL ( SELECT (count(*))::numeric AS new_companies
           FROM companies c
          WHERE ((c.organization_id = b.organization_id) AND (c.user_id = b.user_id) AND (c.created_at >= b.month_start) AND (c.created_at < (b.month_start + '1 mon'::interval)))) co ON (true));

GRANT SELECT ON public.sales_goal_progress TO authenticated;
GRANT SELECT ON public.sales_goals_detailed TO authenticated;
GRANT SELECT ON public.org_leaderboard TO authenticated;
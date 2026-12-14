-- I2: modelo de lead score treinado por organizacao.
-- A heuristica de compute_lead_score continua como fallback enquanto a org nao
-- tiver amostra fechada suficiente (5 ganhos e 5 perdidos) para treinar.

CREATE TABLE IF NOT EXISTS public.lead_score_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  versao text NOT NULL,
  treinado_em timestamptz NOT NULL DEFAULT now(),
  amostra_n integer NOT NULL DEFAULT 0 CHECK (amostra_n >= 0),
  positivos integer NOT NULL DEFAULT 0 CHECK (positivos >= 0),
  negativos integer NOT NULL DEFAULT 0 CHECK (negativos >= 0),
  acuracia numeric(5,4) CHECK (acuracia IS NULL OR (acuracia >= 0 AND acuracia <= 1)),
  pesos jsonb NOT NULL DEFAULT '{}'::jsonb,
  escala jsonb NOT NULL DEFAULT '{}'::jsonb,
  limiar integer NOT NULL DEFAULT 70 CHECK (limiar BETWEEN 0 AND 100),
  ativo boolean NOT NULL DEFAULT true,
  criado_por uuid,
  CONSTRAINT lead_score_models_versao_unica UNIQUE (organization_id, versao)
);

CREATE UNIQUE INDEX IF NOT EXISTS lead_score_models_um_ativo
  ON public.lead_score_models (organization_id) WHERE ativo;

ALTER TABLE public.lead_score_models ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.lead_score_models TO authenticated;
GRANT ALL ON public.lead_score_models TO service_role;

DROP POLICY IF EXISTS "lead_score_models: membro le" ON public.lead_score_models;
CREATE POLICY "lead_score_models: membro le" ON public.lead_score_models
  FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

DROP POLICY IF EXISTS "lead_score_models: admin escreve" ON public.lead_score_models;
CREATE POLICY "lead_score_models: admin escreve" ON public.lead_score_models
  FOR ALL TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'admin'));

COMMENT ON TABLE public.lead_score_models IS
  'Modelo de lead score treinado por organizacao (I2). Pesos aprendidos da diferenca de media entre empresas com deal ganho e perdido.';

-- Features numericas do stakeholder, na mesma definicao da heuristica de compute_lead_score.
CREATE OR REPLACE FUNCTION public.lead_score_features(_stakeholder_id uuid)
RETURNS TABLE (
  cargo_decisor numeric,
  cargo_gestor numeric,
  cargo_operacional numeric,
  tem_email numeric,
  tem_telefone numeric,
  tem_linkedin numeric,
  contato_30d numeric,
  confianca numeric,
  rede_ampla numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
declare
  v_sh public.stakeholders;
  v_seniority text;
  v_membros int;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    return;
  end if;

  -- GUARD: service/cron abre conexao sem auth.uid(); usuario precisa ser membro da org.
  if auth.uid() is not null and not public.is_org_member(v_sh.organization_id, auth.uid()) then
    raise exception 'Proibido: lead_score_features exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  v_seniority := lower(coalesce(v_sh.seniority, '') || ' ' || coalesce(v_sh.role, ''));
  select count(*) into v_membros
    from public.stakeholders s2
   where s2.company_id = v_sh.company_id
     and s2.organization_id = v_sh.organization_id
     and s2.deleted_at is null
     and v_sh.company_id is not null;

  return query select
    case when v_seniority ~ '(ceo|cto|cfo|coo|cmo|founder|socio|sócio|diretor|director|vp|head|chief)' then 1 else 0 end::numeric,
    case when v_seniority ~ '(gerente|manager|coordenador|coordinator|lead|lider|líder)' then 1 else 0 end::numeric,
    case when v_seniority ~ '(analista|analyst|assistente|assistant|estagiario|estagiário|intern)' then 1 else 0 end::numeric,
    case when coalesce(v_sh.email, '') <> '' then 1 else 0 end::numeric,
    case when coalesce(v_sh.phone, '') <> '' then 1 else 0 end::numeric,
    case when coalesce(v_sh.linkedin_url, '') <> '' then 1 else 0 end::numeric,
    case when v_sh.last_contacted_at is not null
              and v_sh.last_contacted_at > now() - interval '30 days' then 1 else 0 end::numeric,
    least(1, greatest(0, coalesce(v_sh.confidence_score, 0)::numeric / 100)),
    case when v_membros >= 2 then 1 else 0 end::numeric;
end;
$fn$;

-- Amostra rotulada: y=1 se a empresa do contato tem deal ganho, y=0 se so tem perdido.
CREATE OR REPLACE FUNCTION public.lead_score_amostra(_org_id uuid)
RETURNS TABLE (
  cargo_decisor numeric,
  cargo_gestor numeric,
  cargo_operacional numeric,
  tem_email numeric,
  tem_telefone numeric,
  tem_linkedin numeric,
  contato_30d numeric,
  confianca numeric,
  rede_ampla numeric,
  y integer
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
begin
  if auth.uid() is not null and not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'Proibido: lead_score_amostra exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  return query
  select f.cargo_decisor, f.cargo_gestor, f.cargo_operacional, f.tem_email, f.tem_telefone,
         f.tem_linkedin, f.contato_30d, f.confianca, f.rede_ampla, t.y
    from public.stakeholders s
    cross join lateral public.lead_score_features(s.id) f
    cross join lateral (
      select case
               when exists (
                 select 1 from public.deals d
                   join public.deal_stages ds on ds.id = d.stage_id
                  where d.organization_id = _org_id
                    and d.company_id = s.company_id
                    and d.deleted_at is null
                    and ds.type = 'won') then 1
               when exists (
                 select 1 from public.deals d
                   join public.deal_stages ds on ds.id = d.stage_id
                  where d.organization_id = _org_id
                    and d.company_id = s.company_id
                    and d.deleted_at is null
                    and ds.type = 'lost') then 0
               else null end as y
    ) t
   where s.organization_id = _org_id
     and s.deleted_at is null
     and s.company_id is not null
     and t.y is not null;
end;
$fn$;

-- Score bruto (soma ponderada das features) das linhas da amostra.
CREATE OR REPLACE FUNCTION public.lead_score_bruto(_org_id uuid, _pesos jsonb)
RETURNS TABLE (y integer, bruto numeric)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  select a.y,
         coalesce((_pesos ->> 'cargo_decisor')::numeric, 0) * a.cargo_decisor
       + coalesce((_pesos ->> 'cargo_gestor')::numeric, 0) * a.cargo_gestor
       + coalesce((_pesos ->> 'cargo_operacional')::numeric, 0) * a.cargo_operacional
       + coalesce((_pesos ->> 'tem_email')::numeric, 0) * a.tem_email
       + coalesce((_pesos ->> 'tem_telefone')::numeric, 0) * a.tem_telefone
       + coalesce((_pesos ->> 'tem_linkedin')::numeric, 0) * a.tem_linkedin
       + coalesce((_pesos ->> 'contato_30d')::numeric, 0) * a.contato_30d
       + coalesce((_pesos ->> 'confianca')::numeric, 0) * a.confianca
       + coalesce((_pesos ->> 'rede_ampla')::numeric, 0) * a.rede_ampla
    from public.lead_score_amostra(_org_id) a;
$fn$;

-- Score bruto de um contato isolado com os pesos do modelo ativo.
CREATE OR REPLACE FUNCTION public.lead_score_bruto_stakeholder(_stakeholder_id uuid, _pesos jsonb)
RETURNS numeric
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  select coalesce((_pesos ->> 'cargo_decisor')::numeric, 0) * f.cargo_decisor
       + coalesce((_pesos ->> 'cargo_gestor')::numeric, 0) * f.cargo_gestor
       + coalesce((_pesos ->> 'cargo_operacional')::numeric, 0) * f.cargo_operacional
       + coalesce((_pesos ->> 'tem_email')::numeric, 0) * f.tem_email
       + coalesce((_pesos ->> 'tem_telefone')::numeric, 0) * f.tem_telefone
       + coalesce((_pesos ->> 'tem_linkedin')::numeric, 0) * f.tem_linkedin
       + coalesce((_pesos ->> 'contato_30d')::numeric, 0) * f.contato_30d
       + coalesce((_pesos ->> 'confianca')::numeric, 0) * f.confianca
       + coalesce((_pesos ->> 'rede_ampla')::numeric, 0) * f.rede_ampla
    from public.lead_score_features(_stakeholder_id) f;
$fn$;

-- Treina (ou retreina) o modelo da organizacao a partir dos deals fechados.
CREATE OR REPLACE FUNCTION public.treinar_lead_score_modelo(_org_id uuid)
RETURNS public.lead_score_models
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
declare
  v_privileged boolean;
  v_pos int;
  v_neg int;
  v_pesos jsonb;
  v_min numeric;
  v_max numeric;
  v_avg_pos numeric;
  v_avg_neg numeric;
  v_limiar int;
  v_acuracia numeric;
  v_versao text;
  v_row public.lead_score_models;
begin
  v_privileged :=
       coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
    OR coalesce(nullif(current_setting('request.jwt.role', true), ''), '') = 'service_role'
    OR session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                        'supabase_storage_admin', 'supabase_realtime_admin')
    OR (auth.uid() IS NOT NULL AND public.has_org_role(_org_id, auth.uid(), 'admin'));

  -- GUARD: so admin da organizacao (ou service/cron) pode treinar o modelo.
  if not v_privileged then
    raise exception 'Proibido: treinar_lead_score_modelo exige admin da organizacao ou service_role'
      using errcode = '42501';
  end if;

  select count(*) filter (where a.y = 1), count(*) filter (where a.y = 0),
         jsonb_build_object(
           'cargo_decisor', round(coalesce(avg(a.cargo_decisor) filter (where a.y = 1), 0) - coalesce(avg(a.cargo_decisor) filter (where a.y = 0), 0), 6),
           'cargo_gestor', round(coalesce(avg(a.cargo_gestor) filter (where a.y = 1), 0) - coalesce(avg(a.cargo_gestor) filter (where a.y = 0), 0), 6),
           'cargo_operacional', round(coalesce(avg(a.cargo_operacional) filter (where a.y = 1), 0) - coalesce(avg(a.cargo_operacional) filter (where a.y = 0), 0), 6),
           'tem_email', round(coalesce(avg(a.tem_email) filter (where a.y = 1), 0) - coalesce(avg(a.tem_email) filter (where a.y = 0), 0), 6),
           'tem_telefone', round(coalesce(avg(a.tem_telefone) filter (where a.y = 1), 0) - coalesce(avg(a.tem_telefone) filter (where a.y = 0), 0), 6),
           'tem_linkedin', round(coalesce(avg(a.tem_linkedin) filter (where a.y = 1), 0) - coalesce(avg(a.tem_linkedin) filter (where a.y = 0), 0), 6),
           'contato_30d', round(coalesce(avg(a.contato_30d) filter (where a.y = 1), 0) - coalesce(avg(a.contato_30d) filter (where a.y = 0), 0), 6),
           'confianca', round(coalesce(avg(a.confianca) filter (where a.y = 1), 0) - coalesce(avg(a.confianca) filter (where a.y = 0), 0), 6),
           'rede_ampla', round(coalesce(avg(a.rede_ampla) filter (where a.y = 1), 0) - coalesce(avg(a.rede_ampla) filter (where a.y = 0), 0), 6)
         )
    into v_pos, v_neg, v_pesos
    from public.lead_score_amostra(_org_id) a;

  if coalesce(v_pos, 0) < 5 or coalesce(v_neg, 0) < 5 then
    raise exception 'Amostra insuficiente para treinar: % ganho(s) e % perdido(s); minimo de 5 de cada',
      coalesce(v_pos, 0), coalesce(v_neg, 0)
      using errcode = '22023';
  end if;

  select min(b.bruto), max(b.bruto),
         avg(b.bruto) filter (where b.y = 1), avg(b.bruto) filter (where b.y = 0)
    into v_min, v_max, v_avg_pos, v_avg_neg
    from public.lead_score_bruto(_org_id, v_pesos) b;

  if v_min is null or v_max is null or v_max - v_min <= 0 then
    raise exception 'Sinais sem variancia na amostra: modelo nao treinado'
      using errcode = '22023';
  end if;

  v_limiar := round(100 * greatest(0, least(1, ((coalesce(v_avg_pos, v_min) + coalesce(v_avg_neg, v_min)) / 2 - v_min) / (v_max - v_min))));

  select round(avg(case when (t.y = 1 and t.sc >= v_limiar) or (t.y = 0 and t.sc < v_limiar) then 1 else 0 end), 4)
    into v_acuracia
    from (
      select b.y, 100 * greatest(0, least(1, (b.bruto - v_min) / (v_max - v_min))) as sc
        from public.lead_score_bruto(_org_id, v_pesos) b
    ) t;

    -- clock_timestamp + sufixo aleatorio: dois treinos no mesmo segundo nao colidem na unique (org, versao)
  v_versao := 'v' || to_char(clock_timestamp() at time zone 'utc', 'YYYYMMDDHH24MISS') || '-' || substr(md5(random()::text), 1, 4);

  update public.lead_score_models
     set ativo = false
   where organization_id = _org_id and ativo;

  insert into public.lead_score_models
    (organization_id, versao, amostra_n, positivos, negativos, acuracia, pesos, escala, limiar, ativo, criado_por)
  values
    (_org_id, v_versao, v_pos + v_neg, v_pos, v_neg, v_acuracia, v_pesos,
     jsonb_build_object('min', round(v_min, 6), 'max', round(v_max, 6)), v_limiar, true, auth.uid())
  returning * into v_row;

  return v_row;
end;
$fn$;

-- Modelo ativo da organizacao (usado pelo painel de configuracoes).
CREATE OR REPLACE FUNCTION public.lead_score_modelo_ativo(_org_id uuid)
RETURNS public.lead_score_models
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
declare
  v_row public.lead_score_models;
begin
  if auth.uid() is not null and not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'Proibido: lead_score_modelo_ativo exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  select * into v_row
    from public.lead_score_models
   where organization_id = _org_id and ativo
   order by treinado_em desc
   limit 1;

  return v_row;
end;
$fn$;

-- Score de um contato: usa o modelo ativo da org e cai na heuristica quando nao ha modelo.
CREATE OR REPLACE FUNCTION public.lead_score_com_modelo(_stakeholder_id uuid)
RETURNS TABLE (score integer, tier text, signals jsonb, modelo text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
declare
  v_sh public.stakeholders;
  v_m public.lead_score_models;
  v_bruto numeric;
  v_min numeric;
  v_max numeric;
  v_score int;
  v_contrib jsonb;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    return query select 0, 'cold'::text, '{}'::jsonb, 'heuristica'::text;
    return;
  end if;

  if auth.uid() is not null and not public.is_org_member(v_sh.organization_id, auth.uid()) then
    raise exception 'Proibido: lead_score_com_modelo exige vinculo com a organizacao'
      using errcode = '42501';
  end if;

  select * into v_m
    from public.lead_score_models
   where organization_id = v_sh.organization_id and ativo
   order by treinado_em desc
   limit 1;

  if not found then
    return query select c.score, c.tier, c.signals, 'heuristica'::text
                   from public.compute_lead_score(_stakeholder_id) c;
    return;
  end if;

  v_min := (v_m.escala ->> 'min')::numeric;
  v_max := (v_m.escala ->> 'max')::numeric;
  v_bruto := public.lead_score_bruto_stakeholder(_stakeholder_id, v_m.pesos);

  if v_bruto is null or v_min is null or v_max is null or v_max - v_min <= 0 then
    return query select c.score, c.tier, c.signals, 'heuristica'::text
                   from public.compute_lead_score(_stakeholder_id) c;
    return;
  end if;

  v_score := round(100 * greatest(0, least(1, (v_bruto - v_min) / (v_max - v_min))));

  select jsonb_build_object(
           'cargo_decisor', round(coalesce((v_m.pesos ->> 'cargo_decisor')::numeric, 0) * f.cargo_decisor, 4),
           'cargo_gestor', round(coalesce((v_m.pesos ->> 'cargo_gestor')::numeric, 0) * f.cargo_gestor, 4),
           'cargo_operacional', round(coalesce((v_m.pesos ->> 'cargo_operacional')::numeric, 0) * f.cargo_operacional, 4),
           'tem_email', round(coalesce((v_m.pesos ->> 'tem_email')::numeric, 0) * f.tem_email, 4),
           'tem_telefone', round(coalesce((v_m.pesos ->> 'tem_telefone')::numeric, 0) * f.tem_telefone, 4),
           'tem_linkedin', round(coalesce((v_m.pesos ->> 'tem_linkedin')::numeric, 0) * f.tem_linkedin, 4),
           'contato_30d', round(coalesce((v_m.pesos ->> 'contato_30d')::numeric, 0) * f.contato_30d, 4),
           'confianca', round(coalesce((v_m.pesos ->> 'confianca')::numeric, 0) * f.confianca, 4),
           'rede_ampla', round(coalesce((v_m.pesos ->> 'rede_ampla')::numeric, 0) * f.rede_ampla, 4)
         )
    into v_contrib
    from public.lead_score_features(_stakeholder_id) f;

  return query select
    v_score,
    case when v_score >= v_m.limiar then 'hot'
         when v_score >= greatest(20, round(v_m.limiar * 0.6)) then 'warm'
         else 'cold' end,
    jsonb_build_object('modelo', v_m.versao, 'bruto', round(v_bruto, 6), 'contribuicoes', coalesce(v_contrib, '{}'::jsonb)),
    v_m.versao;
end;
$fn$;

-- refresh_lead_score passa a gravar o score do modelo ativo e a versao usada.
CREATE OR REPLACE FUNCTION public.refresh_lead_score(_stakeholder_id uuid)
RETURNS public.lead_scores
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
declare
  v_calc record;
  v_sh public.stakeholders;
  v_row public.lead_scores;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    raise exception 'stakeholder % nao encontrado', _stakeholder_id;
  end if;

  select * into v_calc from public.lead_score_com_modelo(_stakeholder_id);

  insert into public.lead_scores (stakeholder_id, organization_id, user_id, score, tier, signals, model_version)
  values (_stakeholder_id, v_sh.organization_id, coalesce(v_sh.user_id, auth.uid()), v_calc.score, v_calc.tier, v_calc.signals, v_calc.modelo)
  on conflict (stakeholder_id) do update
    set score = excluded.score,
        tier = excluded.tier,
        signals = excluded.signals,
        model_version = excluded.model_version,
        computed_at = now(),
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$fn$;

REVOKE ALL ON FUNCTION public.lead_score_features(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.lead_score_amostra(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.lead_score_bruto(uuid, jsonb) FROM public, anon;
REVOKE ALL ON FUNCTION public.lead_score_bruto_stakeholder(uuid, jsonb) FROM public, anon;
REVOKE ALL ON FUNCTION public.treinar_lead_score_modelo(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.lead_score_modelo_ativo(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.lead_score_com_modelo(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.refresh_lead_score(uuid) FROM public, anon;

GRANT EXECUTE ON FUNCTION public.lead_score_features(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lead_score_amostra(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lead_score_bruto(uuid, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lead_score_bruto_stakeholder(uuid, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.treinar_lead_score_modelo(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lead_score_modelo_ativo(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lead_score_com_modelo(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_lead_score(uuid) TO authenticated, service_role;
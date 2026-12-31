CREATE OR REPLACE FUNCTION public.treinar_lead_score_modelo(_org_id uuid)
 RETURNS lead_score_models
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  PERFORM public.exigir_aal2_admin();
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
$function$

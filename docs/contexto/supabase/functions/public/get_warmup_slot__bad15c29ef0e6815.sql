CREATE OR REPLACE FUNCTION public.get_warmup_slot(_org_id uuid, _campaign_id uuid)
 RETURNS TABLE(allowed boolean, daily_limit integer, emails_sent_today integer, remaining integer, current_day integer, reason text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_profile public.warmup_profiles%rowtype;
  v_state public.campaign_warmup_state%rowtype;
  v_today date := current_date;
  v_limit integer;
  v_sent integer;
  v_day integer;
begin
  select * into v_profile
  from public.warmup_profiles
  where organization_id = _org_id and enabled;

  -- Sem perfil: comportamento legado, sem teto.
  if not found then
    return query select true, null::integer, 0, null::integer, null::integer, 'no_profile'::text;
    return;
  end if;

  -- Campanha precisa ser da org informada: o estado e criado com (_org_id,
  -- _campaign_id), entao combinar org e campanha de donos diferentes vazaria
  -- contador entre tenants.
  if not exists (
    select 1 from public.campaigns
    where id = _campaign_id and organization_id = _org_id
  ) then
    raise exception 'campaign % nao pertence a organizacao %', _campaign_id, _org_id
      using errcode = '42501';
  end if;

  -- Dia da semana. isodow: 1=segunda..7=domingo; allowed_weekdays usa
  -- 0=domingo..6=sabado, por isso o domingo (7) vira 0.
  if not (
    (case when extract(isodow from now() at time zone 'UTC') = 7 then 0
          else extract(isodow from now() at time zone 'UTC')::smallint end)
    = any (v_profile.allowed_weekdays)
  ) then
    return query select false, null::integer, 0, 0, null::integer, 'weekday_blocked'::text;
    return;
  end if;

  if extract(hour from now() at time zone 'UTC')::smallint
       not between v_profile.send_window_start and v_profile.send_window_end then
    return query select false, null::integer, 0, 0, null::integer, 'outside_window'::text;
    return;
  end if;

  -- Estado do dia: cria se nao existe, reseta se virou o dia.
  select * into v_state
  from public.campaign_warmup_state
  where campaign_id = _campaign_id;

  if not found then
    insert into public.campaign_warmup_state
      (organization_id, campaign_id, current_day, emails_sent_today, last_reset_date)
    values (_org_id, _campaign_id, 1, 0, v_today)
    returning * into v_state;
  elsif v_state.last_reset_date < v_today then
    -- Avanca o dia do ramp-up uma vez por dia decorrido.
    update public.campaign_warmup_state as s
       set emails_sent_today = 0,
           last_reset_date = v_today,
           current_day = least(
             s.current_day + (v_today - v_state.last_reset_date),
             v_profile.ramp_days
           )
     where s.id = v_state.id
    returning * into v_state;
  end if;

  v_day := v_state.current_day;
  v_limit := least(
    v_profile.start_per_day + v_profile.daily_increment * (v_day - 1),
    v_profile.max_per_day
  );
  v_sent := v_state.emails_sent_today;

  return query select
    (v_sent < v_limit),
    v_limit,
    v_sent,
    greatest(v_limit - v_sent, 0),
    v_day,
    case when v_sent >= v_limit then 'daily_limit_reached' else 'ok' end::text;
end;
$function$

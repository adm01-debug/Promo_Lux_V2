CREATE OR REPLACE FUNCTION public.create_default_deal_stages(_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_org uuid;
begin
  if auth.role() is distinct from 'service_role'
     and (auth.uid() is null or _user_id is distinct from auth.uid()) then
    raise exception 'Acesso negado: só é permitido criar etapas para o próprio usuário';
  end if;

  v_org := public.default_org_for_current_user();
  if v_org is null then
    select organization_id into v_org
      from public.organization_members
     where user_id = _user_id
     order by created_at asc
     limit 1;
  end if;

  if v_org is null then
    raise exception 'Organização não encontrada para o usuário %', _user_id;
  end if;

  -- Serializa chamadas da mesma organização: sem o lock as duas transações
  -- concorrentes veem o funil vazio (foi assim que nasceram as 12 etapas).
  perform pg_advisory_xact_lock(hashtext('deal_stages:' || v_org::text));

  if exists (select 1 from public.deal_stages where organization_id = v_org) then
    return;
  end if;

  insert into public.deal_stages (organization_id, user_id, name, color, position, probability, type)
  select v_org, _user_id, t.nome, t.cor, t.pos, t.prob, t.tipo
    from (values
      ('Lead',        '#94A3B8', 0,  10, 'open'),
      ('Qualificado', '#3B82F6', 1,  25, 'open'),
      ('Proposta',    '#A855F7', 2,  50, 'open'),
      ('Negociação',  '#F59E0B', 3,  75, 'open'),
      ('Ganho',       '#10B981', 4, 100, 'won'),
      ('Perdido',     '#EF4444', 5,   0, 'lost')
    ) as t(nome, cor, pos, prob, tipo)
  on conflict do nothing;
end;
$function$

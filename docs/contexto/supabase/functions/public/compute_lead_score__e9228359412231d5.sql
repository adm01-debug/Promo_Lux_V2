CREATE OR REPLACE FUNCTION public.compute_lead_score(_stakeholder_id uuid)
 RETURNS TABLE(score integer, tier text, signals jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_sh public.stakeholders;
  v_signals jsonb := '{}'::jsonb;
  v_score int := 0;
  v_seniority text;
  v_has_email boolean;
  v_has_phone boolean;
  v_has_linkedin boolean;
  v_recent_contact boolean;
  v_confidence int;
begin
  select * into v_sh from public.stakeholders where id = _stakeholder_id;
  if not found then
    return query select 0, 'cold'::text, '{}'::jsonb;
    return;
  end if;

  -- A-011: mesmo caso do negocio — contato de outra empresa devolvia os sinais
  -- (cargo, canais, confianca) para qualquer usuario logado que tivesse o id.
  if not public.chamada_de_servico()
     and not public.is_org_member(v_sh.organization_id, auth.uid()) then
    return query select 0, 'cold'::text, '{}'::jsonb;
    return;
  end if;

  v_seniority := lower(coalesce(v_sh.seniority, '') || ' ' || coalesce(v_sh.role, ''));
  v_has_email := coalesce(v_sh.email, '') <> '';
  v_has_phone := coalesce(v_sh.phone, '') <> '';
  v_has_linkedin := coalesce(v_sh.linkedin_url, '') <> '';
  v_recent_contact := v_sh.last_contacted_at is not null
                      and v_sh.last_contacted_at > now() - interval '30 days';
  v_confidence := coalesce(v_sh.confidence_score, 0);

  -- cargo: decisor vale mais que influenciador, que vale mais que usuario
  if v_seniority ~ '(ceo|cto|cfo|coo|cmo|founder|socio|sócio|diretor|director|vp|head|chief)' then
    v_score := v_score + 40; v_signals := v_signals || '{"cargo_decisor":40}';
  elsif v_seniority ~ '(gerente|manager|coordenador|coordinator|lead|lider|líder)' then
    v_score := v_score + 25; v_signals := v_signals || '{"cargo_gestor":25}';
  elsif v_seniority ~ '(analista|analyst|assistente|assistant|estagiario|estagiário|intern)' then
    v_score := v_score + 8; v_signals := v_signals || '{"cargo_operacional":8}';
  end if;

  -- canais de contato existentes
  if v_has_email then v_score := v_score + 15; v_signals := v_signals || '{"tem_email":15}'; end if;
  if v_has_phone then v_score := v_score + 10; v_signals := v_signals || '{"tem_telefone":10}'; end if;
  if v_has_linkedin then v_score := v_score + 10; v_signals := v_signals || '{"tem_linkedin":10}'; end if;

  -- engajamento recente e o sinal mais forte de intencao
  if v_recent_contact then
    v_score := v_score + 20; v_signals := v_signals || '{"contato_30d":20}';
  end if;

  -- confianca do dado de origem, escalada para no maximo 10 pontos
  if v_confidence > 0 then
    v_score := v_score + least(10, greatest(0, v_confidence / 10));
    v_signals := v_signals || jsonb_build_object('confianca_origem', least(10, greatest(0, v_confidence / 10)));
  end if;

  v_score := least(100, greatest(0, v_score));

  return query select
    v_score,
    case when v_score >= 70 then 'hot' when v_score >= 40 then 'warm' else 'cold' end,
    v_signals;
end;
$function$

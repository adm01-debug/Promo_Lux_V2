CREATE OR REPLACE FUNCTION public.consentimento_permite(_org uuid, _email text, _finalidade text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- Sem nenhum evento registrado: não bloqueia (legítimo interesse B2B).
  -- Com evento: só o mais recente decide.
  select coalesce(
    (
      select r.status = 'concedido'
      from public.consent_records r
      where r.organization_id = _org
        and lower(r.subject_email) = lower(btrim(_email))
        and r.finalidade = _finalidade
      order by r.created_at desc, r.id desc
      limit 1
    ),
    true
  );
$function$

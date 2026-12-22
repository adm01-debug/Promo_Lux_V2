CREATE OR REPLACE FUNCTION public.touch_last_known_ip()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _ip text;
  _uid uuid := auth.uid();
  _org_id uuid;
BEGIN
  IF _uid IS NULL THEN RETURN; END IF;

  _ip := public.current_request_ip();
  IF _ip IS NULL THEN RETURN; END IF;

  -- Por vinculo: cada usuario guarda o proprio IP.
  UPDATE public.organization_members
     SET last_known_ip = _ip
   WHERE user_id = _uid
     AND deleted_at IS NULL
     AND scim_active
     AND last_known_ip IS DISTINCT FROM _ip;

  -- Ultimo acesso da organizacao (compatibilidade com telas existentes).
  SELECT organization_id INTO _org_id
  FROM public.organization_members
  WHERE user_id = _uid
    AND deleted_at IS NULL
    AND scim_active
  LIMIT 1;
  IF _org_id IS NULL THEN RETURN; END IF;

  UPDATE public.organizations SET last_known_ip = _ip WHERE id = _org_id;
END;
$function$

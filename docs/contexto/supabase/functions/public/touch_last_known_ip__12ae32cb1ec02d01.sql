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

  BEGIN
    _ip := split_part(
      COALESCE(
        current_setting('request.headers', true)::json ->> 'x-forwarded-for',
        current_setting('request.headers', true)::json ->> 'x-real-ip',
        ''
      ), ',', 1);
  EXCEPTION WHEN others THEN
    _ip := NULL;
  END;
  _ip := NULLIF(trim(COALESCE(_ip, '')), '');
  IF _ip IS NULL THEN RETURN; END IF;

  -- Por vinculo: cada usuario guarda o proprio IP.
  UPDATE public.organization_members
     SET last_known_ip = _ip
   WHERE user_id = _uid AND last_known_ip IS DISTINCT FROM _ip;

  -- Ultimo acesso da organizacao (compatibilidade com telas existentes).
  SELECT organization_id INTO _org_id
  FROM public.organization_members WHERE user_id = _uid LIMIT 1;
  IF _org_id IS NULL THEN RETURN; END IF;

  UPDATE public.organizations SET last_known_ip = _ip WHERE id = _org_id;
END;
$function$

CREATE OR REPLACE FUNCTION public.get_my_ip_access()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _ip text;
  _org_id uuid;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('blocked', false, 'ip', null, 'org_id', null, 'rules', 0);
  END IF;

  _ip := public.current_request_ip();
  _org_id := public.ip_blocked_org(_uid);

  RETURN jsonb_build_object(
    'blocked', _org_id IS NOT NULL,
    'ip', _ip,
    'org_id', _org_id,
    'rules', CASE WHEN _org_id IS NULL THEN 0
                  ELSE (SELECT count(*) FROM public.ip_allowlist WHERE organization_id = _org_id)
             END
  );
END;
$function$

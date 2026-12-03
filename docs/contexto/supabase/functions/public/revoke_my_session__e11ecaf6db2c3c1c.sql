CREATE OR REPLACE FUNCTION public.revoke_my_session(_session_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _deleted int;
BEGIN
  IF _uid IS NULL THEN RETURN false; END IF;
  IF _session_id IS NULL THEN RETURN false; END IF;

  DELETE FROM auth.sessions WHERE id = _session_id AND user_id = _uid;
  GET DIAGNOSTICS _deleted = ROW_COUNT;
  RETURN _deleted > 0;
END;
$function$

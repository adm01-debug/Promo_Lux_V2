CREATE OR REPLACE FUNCTION public.revoke_other_sessions()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _current_session uuid;
  _deleted int;
BEGIN
  IF _uid IS NULL THEN RETURN 0; END IF;
  BEGIN
    _current_session := NULLIF(current_setting('request.jwt.claims', true)::json ->> 'session_id', '')::uuid;
  EXCEPTION WHEN others THEN
    _current_session := NULL;
  END;

  DELETE FROM auth.sessions
  WHERE user_id = _uid
    AND (_current_session IS NULL OR id <> _current_session);
  GET DIAGNOSTICS _deleted = ROW_COUNT;
  RETURN _deleted;
END;
$function$

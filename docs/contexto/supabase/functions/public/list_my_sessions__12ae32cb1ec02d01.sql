CREATE OR REPLACE FUNCTION public.list_my_sessions()
 RETURNS TABLE(id uuid, created_at timestamp with time zone, updated_at timestamp with time zone, user_agent text, ip text, is_current boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _current_session uuid;
BEGIN
  BEGIN
    _current_session := NULLIF(current_setting('request.jwt.claims', true)::json ->> 'session_id', '')::uuid;
  EXCEPTION WHEN others THEN
    _current_session := NULL;
  END;

  RETURN QUERY
  SELECT s.id,
         s.created_at,
         s.updated_at,
         COALESCE(s.user_agent, '')::text AS user_agent,
         COALESCE(host(s.ip), '')::text AS ip,
         (s.id = _current_session) AS is_current
  FROM auth.sessions s
  WHERE s.user_id = auth.uid()
  ORDER BY s.updated_at DESC NULLS LAST;
END;
$function$

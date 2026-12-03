CREATE OR REPLACE FUNCTION public.check_oracle_rate_limit(_organization_id uuid, _action text DEFAULT 'search_decisors'::text, _limit integer DEFAULT 30)
 RETURNS TABLE(allowed boolean, current_count integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_window TIMESTAMPTZ:=date_trunc('hour',now()); v_count INTEGER;
BEGIN
  IF _organization_id IS NULL OR _action NOT IN ('search_decisors') THEN RAISE EXCEPTION 'params inválidos'; END IF;
  INSERT INTO public.oracle_rate_limits (organization_id,action,window_start,count) VALUES (_organization_id,_action,v_window,1) ON CONFLICT (organization_id,action,window_start) DO UPDATE SET count=public.oracle_rate_limits.count+1, updated_at=now() RETURNING count INTO v_count;
  RETURN QUERY SELECT (v_count<=_limit)::boolean, v_count, (v_window+interval'1 hour');
END;
$function$

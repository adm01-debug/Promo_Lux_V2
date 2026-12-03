CREATE OR REPLACE FUNCTION public.apollo_rate_disable(p_seconds integer, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.apollo_rate_state (bucket) VALUES ('global') ON CONFLICT (bucket) DO NOTHING;
  UPDATE public.apollo_rate_state SET disabled_until=now()+make_interval(secs=>GREATEST(p_seconds,60)), last_error=LEFT(COALESCE(p_reason,'unknown'),500), updated_at=now() WHERE bucket='global';
END;
$function$

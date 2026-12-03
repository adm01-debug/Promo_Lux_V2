CREATE OR REPLACE FUNCTION public.apollo_rate_consume()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v public.apollo_rate_state;
BEGIN
  INSERT INTO public.apollo_rate_state (bucket) VALUES ('global') ON CONFLICT (bucket) DO NOTHING;
  SELECT * INTO v FROM public.apollo_rate_state WHERE bucket='global' FOR UPDATE;
  IF v.disabled_until IS NOT NULL AND v.disabled_until>now() THEN RETURN jsonb_build_object('allowed',false,'reason','cooldown','retry_after_seconds',CEIL(EXTRACT(EPOCH FROM (v.disabled_until-now())))::int); END IF;
  IF v.window_start<date_trunc('minute',now()) THEN v.window_start:=date_trunc('minute',now()); v.request_count:=0; END IF;
  IF v.day_start<(now() AT TIME ZONE 'UTC')::date THEN v.day_start:=(now() AT TIME ZONE 'UTC')::date; v.day_count:=0; END IF;
  IF v.day_count>=v.limit_per_day THEN UPDATE public.apollo_rate_state SET window_start=v.window_start,request_count=v.request_count,day_start=v.day_start,day_count=v.day_count,updated_at=now() WHERE bucket='global'; RETURN jsonb_build_object('allowed',false,'reason','daily_limit','retry_after_seconds',3600); END IF;
  IF v.request_count>=v.limit_per_minute THEN UPDATE public.apollo_rate_state SET window_start=v.window_start,request_count=v.request_count,day_start=v.day_start,day_count=v.day_count,updated_at=now() WHERE bucket='global'; RETURN jsonb_build_object('allowed',false,'reason','minute_limit','retry_after_seconds',GREATEST(1,60-EXTRACT(SECOND FROM now())::int)); END IF;
  UPDATE public.apollo_rate_state SET window_start=v.window_start,request_count=v.request_count+1,day_start=v.day_start,day_count=v.day_count+1,disabled_until=NULL,updated_at=now() WHERE bucket='global';
  RETURN jsonb_build_object('allowed',true,'reason','ok','minute_remaining',v.limit_per_minute-v.request_count-1,'daily_remaining',v.limit_per_day-v.day_count-1);
END;
$function$

CREATE OR REPLACE FUNCTION public.cnpj_reserve_rate_slot(_source text, _limit_per_minute integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_window timestamptz := date_trunc('minute', now()); v_count integer;
BEGIN
  INSERT INTO public.cnpj_enrich_rate_state(source, window_start, request_count, limit_per_minute) VALUES (_source, v_window, 0, _limit_per_minute) ON CONFLICT (source) DO NOTHING;
  UPDATE public.cnpj_enrich_rate_state SET window_start = v_window, request_count = 0, limit_per_minute = _limit_per_minute, updated_at = now() WHERE source = _source AND window_start < v_window;
  UPDATE public.cnpj_enrich_rate_state SET request_count = request_count + 1, updated_at = now() WHERE source = _source AND request_count < _limit_per_minute RETURNING request_count INTO v_count;
  RETURN v_count IS NOT NULL;
END;
$function$

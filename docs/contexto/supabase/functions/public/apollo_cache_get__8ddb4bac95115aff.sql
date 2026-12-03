CREATE OR REPLACE FUNCTION public.apollo_cache_get(p_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_row public.apollo_search_cache;
BEGIN
  UPDATE public.apollo_search_cache SET hit_count=hit_count+1 WHERE cache_key=p_key AND expires_at>now() RETURNING * INTO v_row;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('status',v_row.status,'payload',v_row.payload,'contact_count',v_row.contact_count,'fetched_at',v_row.fetched_at,'hit_count',v_row.hit_count);
END;
$function$

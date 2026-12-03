CREATE OR REPLACE FUNCTION public.apollo_cache_put(p_key text, p_domain text, p_status text, p_payload jsonb, p_contact_count integer, p_ttl_seconds integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.apollo_search_cache (cache_key,domain,status,payload,contact_count,fetched_at,expires_at)
  VALUES (p_key,p_domain,p_status,COALESCE(p_payload,'{}'),GREATEST(p_contact_count,0),now(),now()+make_interval(secs=>GREATEST(p_ttl_seconds,60)))
  ON CONFLICT (cache_key) DO UPDATE SET domain=EXCLUDED.domain,status=EXCLUDED.status,payload=EXCLUDED.payload,contact_count=EXCLUDED.contact_count,fetched_at=EXCLUDED.fetched_at,expires_at=EXCLUDED.expires_at;
  DELETE FROM public.apollo_search_cache WHERE expires_at<now()-interval'7 days';
END;
$function$

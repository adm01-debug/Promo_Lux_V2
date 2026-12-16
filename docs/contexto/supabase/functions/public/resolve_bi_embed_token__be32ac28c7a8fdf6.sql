CREATE OR REPLACE FUNCTION public.resolve_bi_embed_token(_token_hash text)
 RETURNS TABLE(organization_id uuid, allowed_reports text[])
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF _token_hash IS NULL OR length(_token_hash) < 32 THEN
    RETURN;
  END IF;

  RETURN QUERY
  UPDATE public.bi_embed_tokens t
     SET last_used_at = now(),
         views = t.views + 1
   WHERE t.token_hash = _token_hash
     AND t.active
     AND t.deleted_at IS NULL
     AND (t.expires_at IS NULL OR t.expires_at > now())
  RETURNING t.organization_id, t.allowed_reports;
END;
$function$

CREATE OR REPLACE FUNCTION public.fn_lusha_contact_mark_cache_hit(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN IF p_id IS NULL THEN RETURN; END IF; UPDATE public.lusha_contacts SET last_recheck_at=now() WHERE id=p_id; END;
$function$

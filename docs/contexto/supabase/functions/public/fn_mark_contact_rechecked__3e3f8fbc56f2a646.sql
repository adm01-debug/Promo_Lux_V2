CREATE OR REPLACE FUNCTION public.fn_mark_contact_rechecked(p_id uuid, p_enrichment_status text DEFAULT 'enriched'::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_id IS NULL THEN RETURN false; END IF;
  UPDATE public.lusha_contacts SET last_recheck_at=now(),last_enriched_at=now(),enrichment_status=p_enrichment_status,updated_at=now() WHERE id=p_id;
  RETURN FOUND;
END;
$function$

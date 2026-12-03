CREATE OR REPLACE FUNCTION public.fn_lusha_contact_cache_lookup(p_linkedin_url text, p_organization_id uuid DEFAULT NULL::uuid)
 RETURNS SETOF lusha_contacts
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
BEGIN
  IF length(btrim(coalesce(p_linkedin_url,'')))=0 THEN RETURN; END IF;
  RETURN QUERY SELECT lc.* FROM public.lusha_contacts lc WHERE lower(rtrim(btrim(lc.linkedin_url),'/'))=lower(rtrim(btrim(p_linkedin_url),'/')) AND (p_organization_id IS NULL OR lc.organization_id=p_organization_id) AND lc.last_enriched_at IS NOT NULL AND lc.last_enriched_at>(now()-(coalesce(lc.data_freshness_ttl,90)||' days')::interval) AND lc.enrichment_status NOT IN ('pending_enrichment','pending','error','error_lusha','skipped','cancelled') AND (lc.has_email=true OR lc.has_phone=true) ORDER BY lc.last_enriched_at DESC LIMIT 1;
END;
$function$

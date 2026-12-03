CREATE OR REPLACE FUNCTION public.fn_lux_enrichment_gate(p_linkedin_url text, p_organization_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_hit public.lusha_contacts;
BEGIN
  IF length(btrim(coalesce(p_linkedin_url,'')))=0 THEN RETURN jsonb_build_object('action','skip','reason','empty_linkedin_url'); END IF;
  SELECT lc.* INTO v_hit FROM public.lusha_contacts lc 
  WHERE lower(rtrim(btrim(lc.linkedin_url),'/'))=lower(rtrim(btrim(p_linkedin_url),'/'))
    AND lc.organization_id=p_organization_id AND lc.last_enriched_at IS NOT NULL
    AND lc.last_enriched_at>(now()-(coalesce(lc.data_freshness_ttl,90)||' days')::interval)
  ORDER BY lc.last_enriched_at DESC LIMIT 1;
  IF FOUND THEN
    UPDATE public.lusha_contacts SET last_recheck_at=now() WHERE id=v_hit.id;
    RETURN jsonb_build_object('action','cache_hit','contact_id',v_hit.id,'organization_id',v_hit.organization_id,'linkedin_url',v_hit.linkedin_url,'enrichment_status',v_hit.enrichment_status,'has_email',v_hit.has_email,'has_phone',v_hit.has_phone,'last_enriched_at',v_hit.last_enriched_at,'credits_saved',1);
  END IF;
  RETURN jsonb_build_object('action','enrich','linkedin_url',p_linkedin_url,'organization_id',p_organization_id,'reason','not_in_cache_or_stale');
END;
$function$

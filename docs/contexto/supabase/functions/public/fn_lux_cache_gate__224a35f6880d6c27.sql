CREATE OR REPLACE FUNCTION public.fn_lux_cache_gate(p_linkedin_url text, p_organization_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE hit public.lusha_contacts;
BEGIN
  IF length(btrim(coalesce(p_linkedin_url,'')))=0 THEN RETURN jsonb_build_object('cache_hit',false,'should_enrich',false,'reason','no_linkedin_url'); END IF;
  SELECT * INTO hit FROM public.fn_lusha_contact_cache_lookup(p_linkedin_url,p_organization_id);
  IF FOUND THEN RETURN jsonb_build_object('cache_hit',true,'should_enrich',false,'reason','fresh_cache','contact_id',hit.id,'full_name',hit.full_name,'first_name',hit.first_name,'job_title',hit.job_title,'company',hit.lusha_company_name,'email',hit.email,'has_email',hit.has_email,'has_phone',hit.has_phone,'linkedin_url',hit.linkedin_url,'enrichment_status',hit.enrichment_status,'last_enriched_at',hit.last_enriched_at);
  ELSE RETURN jsonb_build_object('cache_hit',false,'should_enrich',true,'reason','cache_miss'); END IF;
END;
$function$

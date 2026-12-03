CREATE OR REPLACE FUNCTION public.fn_lux_cache_stats(p_organization_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(metric text, value bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT 'total_contacts'::text, count(*) FROM public.lusha_contacts WHERE (p_organization_id IS NULL OR organization_id=p_organization_id)
  UNION ALL SELECT 'cache_eligible_90d', count(*) FROM public.lusha_contacts WHERE (p_organization_id IS NULL OR organization_id=p_organization_id) AND last_enriched_at>now()-interval'90 days' AND linkedin_url IS NOT NULL AND btrim(linkedin_url)<>''
  UNION ALL SELECT 'cache_hits_recorded', count(*) FROM public.lusha_contacts WHERE (p_organization_id IS NULL OR organization_id=p_organization_id) AND last_recheck_at IS NOT NULL
  UNION ALL SELECT 'pending_enrichment', count(*) FROM public.lusha_contacts WHERE (p_organization_id IS NULL OR organization_id=p_organization_id) AND enrichment_status='pending_enrichment'
  UNION ALL SELECT 'duplicates_flagged', count(*) FROM public.lusha_contacts WHERE (p_organization_id IS NULL OR organization_id=p_organization_id) AND is_duplicate=true;
$function$

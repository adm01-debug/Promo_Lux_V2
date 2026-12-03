CREATE OR REPLACE FUNCTION public.fn_lux_save_enriched_contact(p_organization_id uuid, p_user_id uuid, p_linkedin_url text, p_lusha_company_name text, p_full_name text, p_enrichment_status text, p_raw_payload jsonb DEFAULT '{}'::jsonb, p_has_email boolean DEFAULT false, p_has_phone boolean DEFAULT false, p_dedup_hash text DEFAULT NULL::text, p_session_id text DEFAULT NULL::text)
 RETURNS TABLE(contact_id uuid, was_created boolean, enrichment_status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_id uuid; v_was_created boolean; v_status text;
BEGIN
  IF p_organization_id IS NULL THEN RAISE EXCEPTION 'organization_id Ã© obrigatÃ³rio'; END IF;
  IF length(btrim(coalesce(p_linkedin_url,'')))=0 THEN RAISE EXCEPTION 'linkedin_url nÃ£o pode ser vazia'; END IF;
  IF length(btrim(coalesce(p_full_name,'')))=0 THEN RAISE EXCEPTION 'full_name Ã© obrigatÃ³rio'; END IF;
  INSERT INTO public.lusha_contacts (organization_id,user_id,linkedin_url,lusha_company_name,full_name,enrichment_status,raw_lusha_payload,has_email,has_phone,dedup_hash,session_id,last_enriched_at,enrichment_attempts)
  VALUES (p_organization_id,coalesce(p_user_id,auth.uid()),p_linkedin_url,coalesce(p_lusha_company_name,'N/A'),p_full_name,p_enrichment_status,coalesce(p_raw_payload,'{}'),p_has_email,p_has_phone,p_dedup_hash,
    CASE WHEN p_session_id IS NULL THEN NULL ELSE p_session_id::uuid END,
    now(),1)
  ON CONFLICT (organization_id,lower(rtrim(btrim(linkedin_url),'/')))
  WHERE linkedin_url IS NOT NULL AND btrim(linkedin_url)<>''
  DO UPDATE SET
    enrichment_status=EXCLUDED.enrichment_status,
    raw_lusha_payload=EXCLUDED.raw_lusha_payload,
    has_email=EXCLUDED.has_email,
    has_phone=EXCLUDED.has_phone,
    lusha_company_name=EXCLUDED.lusha_company_name,
    full_name=EXCLUDED.full_name,
    last_enriched_at=now(),
    updated_at=now(),
    enrichment_attempts=public.lusha_contacts.enrichment_attempts+1,
    dedup_hash=coalesce(EXCLUDED.dedup_hash,public.lusha_contacts.dedup_hash),
    session_id=coalesce(EXCLUDED.session_id,public.lusha_contacts.session_id),
    is_duplicate=CASE WHEN public.lusha_contacts.last_enriched_at IS NOT NULL THEN true ELSE false END
  RETURNING id,(xmax=0) AS was_created,public.lusha_contacts.enrichment_status INTO v_id,v_was_created,v_status;
  RETURN QUERY SELECT v_id,v_was_created,v_status;
END;
$function$

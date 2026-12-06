CREATE OR REPLACE FUNCTION public.erase_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid DEFAULT NULL::uuid, _reason text DEFAULT NULL::text, _subject_handles text[] DEFAULT NULL::text[], _subject_urls text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _email text;
  _tok text;
  _masked_email text;
  _handles text[];
  _urls text[];
  _n_stake int := 0;
  _n_lusha int := 0;
  _n_supp int := 0;
  _n_prof int := 0;
  _n_camp int := 0;
  _n_insta int := 0;
  _n_web int := 0;
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode apagar dados de titular' USING ERRCODE = '42501';
  END IF;

  IF _subject_email IS NULL OR position('@' in _subject_email) <= 1 THEN
    RAISE EXCEPTION 'email do titular invalido' USING ERRCODE = '22023';
  END IF;

  _email := lower(btrim(_subject_email));
  _tok := public.dsar_token(_email);
  _masked_email := _tok || '@erased.invalid';
  SELECT coalesce(array_agg(distinct lower(btrim(replace(h, '@', '')))), '{}'::text[])
    INTO _handles
    FROM unnest(coalesce(_subject_handles, '{}'::text[])) AS h
   WHERE btrim(h) <> '';
  _urls := coalesce(_subject_urls, '{}'::text[]);

  _n_stake := public._dsar_pseudonymize(
    'stakeholders', _org_id, _email, _tok, _masked_email,
    '["full_name","email","phone","linkedin_url","notes","avatar_url","raw_data","department","role","seniority","tags"]'::jsonb
  );

  _n_lusha := public._dsar_pseudonymize(
    'lusha_contacts', _org_id, _email, _tok, _masked_email,
    '["full_name","first_name","email","phone_raw","phone_formatted","linkedin_url","raw_lusha_payload","raw_leadcontact_email","raw_leadcontact_phone","company_linkedin_url","x_url","department_pt","department_en","job_title","seniority","linkedin_public_id","linkedin_skills","linkedin_awards","linkedin_certifications","linkedin_courses"]'::jsonb
  );

  _n_supp := public._dsar_pseudonymize(
    'email_suppressions', _org_id, _email, _tok, _masked_email,
    '["email","notes"]'::jsonb
  );

  -- Item 49: contato abordado em campanha de e-mail.
  _n_camp := public._dsar_pseudonymize(
    'campaign_recipients', _org_id, _email, _tok, _masked_email,
    '["full_name","email"]'::jsonb
  );

  -- Item 49: perfil raspado do Instagram. O @handle e o vinculo com a pessoa,
  -- entao ele tambem sai; a linha fica para nao quebrar a fila.
  IF cardinality(_handles) > 0 THEN
    UPDATE public.instagram_scrape_results
       SET target_value = '[apagado]',
           raw = NULL,
           normalized = NULL
     WHERE organization_id = _org_id
       AND lower(btrim(replace(target_value, '@', ''))) = ANY (_handles);
    GET DIAGNOSTICS _n_insta = ROW_COUNT;
  END IF;

  -- Item 49: paginas raspadas do titular. Destroi o conteudo, mantem a linha
  -- (o worker e a contagem de fila dependem dela).
  IF coalesce(cardinality(_urls), 0) > 0 THEN
    UPDATE public.web_scrape_results
       SET title = '[apagado]',
           description = NULL,
           markdown = NULL,
           links = NULL,
           extracted_json = NULL,
           partial_content = NULL
     WHERE organization_id = _org_id
       AND (url = ANY (_urls) OR final_url = ANY (_urls));
    GET DIAGNOSTICS _n_web = ROW_COUNT;
  END IF;

  -- profiles do usuario titular (escopo global do usuario, nao da org)
  IF _subject_user_id IS NOT NULL THEN
    UPDATE public.profiles
       SET full_name = _tok,
           avatar_url = NULL,
           updated_at = now()
     WHERE id = _subject_user_id;
    GET DIAGNOSTICS _n_prof = ROW_COUNT;
  END IF;

  _result := jsonb_build_object(
    'organization_id', _org_id,
    'executed_at', now(),
    'executed_by', auth.uid(),
    'subject_email_token', _tok,
    'reason', _reason,
    'legal_basis', 'LGPD art. 18 VI / GDPR art. 17 (direito ao esquecimento)',
    'counts', jsonb_build_object(
      'stakeholders', _n_stake,
      'lusha_contacts', _n_lusha,
      'email_suppressions', _n_supp,
      'campaign_recipients', _n_camp,
      'instagram_scrape_results', _n_insta,
      'web_scrape_results', _n_web,
      'profiles', _n_prof
    )
  );

  INSERT INTO public.audit_logs (organization_id, user_id, action, table_name, metadata)
  VALUES (
    _org_id,
    auth.uid(),
    'dsar.erasure',
    'data_subject_requests',
    _result
  );

  RETURN _result;
END;
$function$

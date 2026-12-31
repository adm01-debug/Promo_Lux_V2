CREATE OR REPLACE FUNCTION public.export_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid DEFAULT NULL::uuid, _subject_handles text[] DEFAULT NULL::text[], _subject_urls text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _email text;
  _handles text[];
  _urls text[];
  _stakeholders jsonb;
  _lusha jsonb;
  _suppressions jsonb;
  _memberships jsonb;
  _profile jsonb;
  _campaign jsonb;
  _instagram jsonb;
  _web jsonb;
  _activities int;
  _result jsonb;
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode exportar dados de titular' USING ERRCODE = '42501';
  END IF;

  IF _subject_email IS NULL OR position('@' in _subject_email) <= 1 THEN
    RAISE EXCEPTION 'email do titular invalido' USING ERRCODE = '22023';
  END IF;

  _email := lower(btrim(_subject_email));
  SELECT coalesce(array_agg(distinct lower(btrim(replace(h, '@', '')))), '{}'::text[])
    INTO _handles
    FROM unnest(coalesce(_subject_handles, '{}'::text[])) AS h
   WHERE btrim(h) <> '';
  _urls := coalesce(_subject_urls, '{}'::text[]);

  SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.created_at), '[]'::jsonb)
    INTO _stakeholders
  FROM public.stakeholders s
  WHERE s.organization_id = _org_id
    AND (lower(s.email) = _email OR (_subject_user_id IS NOT NULL AND s.user_id = _subject_user_id));

  SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.created_at), '[]'::jsonb)
    INTO _lusha
  FROM public.lusha_contacts l
  WHERE l.organization_id = _org_id
    AND lower(l.email) = _email;

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.created_at), '[]'::jsonb)
    INTO _suppressions
  FROM public.email_suppressions e
  WHERE e.organization_id = _org_id
    AND lower(e.email) = _email;

  SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.created_at), '[]'::jsonb)
    INTO _memberships
  FROM public.organization_members m
  WHERE m.organization_id = _org_id
    AND _subject_user_id IS NOT NULL
    AND m.user_id = _subject_user_id;

  IF _subject_user_id IS NOT NULL THEN
    SELECT to_jsonb(p) INTO _profile FROM public.profiles p WHERE p.id = _subject_user_id;
  END IF;

  -- Item 49: abordagem em campanha de e-mail.
  SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.created_at), '[]'::jsonb)
    INTO _campaign
  FROM public.campaign_recipients c
  WHERE c.organization_id = _org_id
    AND lower(c.email) = _email;

  -- Item 49: perfil raspado do Instagram (@handle).
  SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.created_at), '[]'::jsonb)
    INTO _instagram
  FROM public.instagram_scrape_results i
  WHERE i.organization_id = _org_id
    AND cardinality(_handles) > 0
    AND lower(btrim(replace(i.target_value, '@', ''))) = ANY (_handles);

  -- Item 49: paginas raspadas (URL do perfil ou da materia).
  SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY w.created_at), '[]'::jsonb)
    INTO _web
  FROM public.web_scrape_results w
  WHERE w.organization_id = _org_id
    AND cardinality(_urls) > 0
    AND (w.url = ANY (_urls) OR w.final_url = ANY (_urls));

  SELECT count(*)::int INTO _activities
  FROM public.deal_activities a
  WHERE a.organization_id = _org_id
    AND (
      lower(coalesce(a.content, '')) LIKE '%' || _email || '%'
      OR lower(coalesce(a.title, '')) LIKE '%' || _email || '%'
    );

  _result := jsonb_build_object(
    'organization_id', _org_id,
    'generated_at', now(),
    'generated_by', auth.uid(),
    'subject', jsonb_build_object(
      'email', _email,
      'user_id', _subject_user_id,
      'handles', to_jsonb(_handles),
      'urls', to_jsonb(_urls),
      'legal_basis', 'LGPD art. 18 II / GDPR art. 15 (direito de acesso e portabilidade)'
    ),
    'stakeholders', _stakeholders,
    'lusha_contacts', _lusha,
    'email_suppressions', _suppressions,
    'memberships', _memberships,
    'profile', _profile,
    'campaign_recipients', _campaign,
    'instagram_scrape_results', _instagram,
    'web_scrape_results', _web,
    'deal_activities_mentioning_subject', _activities,
    'counts', jsonb_build_object(
      'stakeholders', jsonb_array_length(_stakeholders),
      'lusha_contacts', jsonb_array_length(_lusha),
      'email_suppressions', jsonb_array_length(_suppressions),
      'memberships', jsonb_array_length(_memberships),
      'campaign_recipients', jsonb_array_length(_campaign),
      'instagram_scrape_results', jsonb_array_length(_instagram),
      'web_scrape_results', jsonb_array_length(_web),
      'deal_activities', _activities
    )
  );

  RETURN _result;
END;
$function$

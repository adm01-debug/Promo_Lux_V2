CREATE OR REPLACE FUNCTION public.admin_salvar_novidade(p_slug text, p_title text, p_body text DEFAULT ''::text, p_category text DEFAULT 'feature'::text, p_version text DEFAULT NULL::text, p_published_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS changelog_entries
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _linha public.changelog_entries%ROWTYPE;
  _slug text := nullif(btrim(coalesce(p_slug, '')), '');
  _title text := nullif(btrim(coalesce(p_title, '')), '');
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;
  IF _slug IS NULL OR _title IS NULL THEN
    RAISE EXCEPTION 'slug e titulo sao obrigatorios' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.changelog_entries (slug, title, body, category, version, published_at)
  VALUES (
    _slug,
    _title,
    coalesce(p_body, ''),
    coalesce(nullif(btrim(coalesce(p_category, '')), ''), 'feature'),
    nullif(btrim(coalesce(p_version, '')), ''),
    coalesce(p_published_at, now())
  )
  ON CONFLICT (slug) DO UPDATE
    SET title = excluded.title,
        body = excluded.body,
        category = excluded.category,
        version = excluded.version,
        published_at = excluded.published_at
  RETURNING * INTO _linha;

  RETURN _linha;
END;
$function$

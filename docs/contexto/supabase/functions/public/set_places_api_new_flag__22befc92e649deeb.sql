CREATE OR REPLACE FUNCTION public.set_places_api_new_flag(_enabled boolean)
 RETURNS feature_flags
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  result public.feature_flags%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_role(uid, 'admin'::app_role) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.feature_flags (flag_key, is_enabled, config)
  VALUES (
    'use_places_api_new',
    COALESCE(_enabled, false),
    jsonb_build_object(
      'description', 'Melhoria #3 — usa Places API (New) oficial em vez de scraping HTML. Requer conector Google Maps linkado.',
      'requires_connector', 'google_maps'
    )
  )
  ON CONFLICT (flag_key) DO UPDATE
    SET is_enabled = COALESCE(_enabled, false),
        updated_at = now()
  RETURNING * INTO result;

  RETURN result;
END;
$function$

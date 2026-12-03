CREATE OR REPLACE FUNCTION public.is_places_api_new_enabled()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT is_enabled FROM public.feature_flags WHERE flag_key = 'use_places_api_new'),
    false
  );
$function$

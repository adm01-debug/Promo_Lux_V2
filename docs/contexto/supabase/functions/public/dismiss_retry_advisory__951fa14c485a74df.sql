CREATE OR REPLACE FUNCTION public.dismiss_retry_advisory(_advisory_id uuid)
 RETURNS retry_policy_advisories
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  result public.retry_policy_advisories%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;

  IF adv.dismissed_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already dismissed' USING ERRCODE = '55000';
  END IF;
  IF adv.applied_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already applied' USING ERRCODE = '55000';
  END IF;

  IF adv.organization_id IS NULL THEN
    IF NOT public.has_role(uid, 'admin'::app_role) THEN
      RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
    END IF;
  ELSIF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  UPDATE public.retry_policy_advisories
     SET dismissed_at = now()
   WHERE id = adv.id
  RETURNING * INTO result;

  RETURN result;
END;
$function$

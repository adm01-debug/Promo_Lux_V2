CREATE OR REPLACE FUNCTION public.rollback_retry_advisory(_advisory_id uuid)
 RETURNS org_retry_policies
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  result public.org_retry_policies%ROWTYPE;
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
  IF adv.applied_at IS NULL THEN
    RAISE EXCEPTION 'advisory not applied' USING ERRCODE = '55000';
  END IF;
  IF adv.rolled_back_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already rolled back' USING ERRCODE = '55000';
  END IF;
  IF adv.applied_scope <> 'org' OR adv.organization_id IS NULL THEN
    RAISE EXCEPTION 'only org-scoped advisories can be rolled back' USING ERRCODE = '55000';
  END IF;
  IF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF adv.previous_policy IS NULL THEN
    RAISE EXCEPTION 'no previous policy stored' USING ERRCODE = '55000';
  END IF;

  UPDATE public.retry_policy_advisories
     SET rolled_back_at = now(), rolled_back_by = uid
   WHERE id = adv.id;

  INSERT INTO public.org_retry_policies (organization_id, policy, source_advisory_id, updated_at, updated_by)
  VALUES (adv.organization_id, adv.previous_policy, NULL, now(), uid)
  ON CONFLICT (organization_id) DO UPDATE
    SET policy = EXCLUDED.policy,
        source_advisory_id = NULL,
        updated_at = now(),
        updated_by = uid
  RETURNING * INTO result;

  RETURN result;
END;
$function$

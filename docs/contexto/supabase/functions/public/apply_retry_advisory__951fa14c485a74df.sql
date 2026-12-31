CREATE OR REPLACE FUNCTION public.apply_retry_advisory(_advisory_id uuid)
 RETURNS org_retry_policies
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  prev public.org_retry_policies%ROWTYPE;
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

  IF adv.applied_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already applied' USING ERRCODE = '55000';
  END IF;
  IF adv.dismissed_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory dismissed' USING ERRCODE = '55000';
  END IF;

  IF adv.organization_id IS NULL THEN
    IF NOT public.has_role(uid, 'admin'::app_role) THEN
      RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
    END IF;
    UPDATE public.retry_policy_advisories
       SET applied_at = now(), applied_by = uid, applied_scope = 'global'
     WHERE id = adv.id;
    RETURN NULL;
  END IF;

  IF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO prev FROM public.org_retry_policies WHERE organization_id = adv.organization_id;

  UPDATE public.retry_policy_advisories
     SET applied_at = now(),
         applied_by = uid,
         applied_scope = 'org',
         previous_policy = COALESCE(prev.policy, adv.current_policy)
   WHERE id = adv.id;

  INSERT INTO public.org_retry_policies (organization_id, policy, source_advisory_id, updated_at, updated_by)
  VALUES (adv.organization_id, adv.candidate_policy, adv.id, now(), uid)
  ON CONFLICT (organization_id) DO UPDATE
    SET policy = EXCLUDED.policy,
        source_advisory_id = EXCLUDED.source_advisory_id,
        updated_at = now(),
        updated_by = uid
  RETURNING * INTO result;

  RETURN result;
END;
$function$

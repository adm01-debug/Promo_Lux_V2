CREATE OR REPLACE FUNCTION public.record_org_violation(_expected_org uuid, _payload jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'violacao de organizacao so pode ser registrada por usuario autenticado'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- O payload vem do cliente e e apenas informativo; o que identifica a
  -- tentativa e o ator (auth.uid()) e a organizacao esperada.
  INSERT INTO public.audit_logs (
    actor_id, table_name, record_id, action, old_data, new_data, organization_id
  ) VALUES (
    v_actor,
    '__org_violation',
    v_actor,
    'update',
    NULL,
    COALESCE(_payload, '{}'::jsonb),
    _expected_org
  );
END;
$function$

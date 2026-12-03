CREATE OR REPLACE FUNCTION public.verify_scim_token(p_org_id uuid, p_token text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_hash text;
BEGIN
  SELECT scim_token_hash INTO v_hash
    FROM public.organizations
   WHERE id = p_org_id;

  RETURN v_hash IS NOT NULL
    AND v_hash = encode(sha256(p_token::bytea), 'hex');
END;
$function$

CREATE OR REPLACE FUNCTION public.generate_scim_token(p_org_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_token text;
  v_hash  text;
BEGIN
  PERFORM public.exigir_aal2_admin();
  -- Somente admin pode gerar token SCIM
  IF NOT has_org_role(p_org_id, auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  -- Token aleatorio de 32 bytes em hex
  v_token := encode(gen_random_bytes(32), 'hex');
  v_hash  := encode(sha256(v_token::bytea), 'hex');

  UPDATE public.organizations
     SET scim_token_hash = v_hash
   WHERE id = p_org_id;

  -- Retorna o token em texto-plano UMA vez; o hash fica no banco
  RETURN v_token;
END;
$function$

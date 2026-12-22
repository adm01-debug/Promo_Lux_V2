CREATE OR REPLACE FUNCTION public.touch_api_key(_key_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- A-011: marcava "ultimo uso" em chave de API de qualquer empresa. Quem
  -- valida a chave de verdade e a edge (service_role); usuario logado so mexe na
  -- chave da propria organizacao (ou na que ele mesmo criou, para as linhas
  -- antigas, sem organizacao).
  UPDATE public.api_keys SET last_used_at = now()
   WHERE id = _key_id
     AND (
       public.chamada_de_servico()
       OR public.is_org_member(organization_id, auth.uid())
       OR user_id = auth.uid()
     );
$function$

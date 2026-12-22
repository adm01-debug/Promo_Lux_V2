CREATE OR REPLACE FUNCTION public.organizacao_para_aviso(_user_id uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT m.organization_id
    FROM public.organization_members m
   WHERE m.user_id = _user_id
     AND m.deleted_at IS NULL
     AND m.scim_active
   ORDER BY m.created_at, m.organization_id
   LIMIT 1;
$function$

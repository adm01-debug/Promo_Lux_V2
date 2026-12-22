CREATE OR REPLACE FUNCTION public.org_member_last_ips(_org_id uuid)
 RETURNS TABLE(user_id uuid, nome text, papel text, last_known_ip text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF _org_id IS NULL OR auth.uid() IS NULL THEN
    RETURN;
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::app_role) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT m.user_id,
         COALESCE(p.full_name, '') AS nome,
         m.role::text AS papel,
         m.last_known_ip
    FROM public.organization_members m
    LEFT JOIN public.profiles p ON p.id = m.user_id
   WHERE m.organization_id = _org_id
     AND m.deleted_at IS NULL
     AND m.last_known_ip IS NOT NULL
   ORDER BY COALESCE(p.full_name, ''), m.user_id;
END;
$function$

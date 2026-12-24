CREATE OR REPLACE FUNCTION public.minha_quota_api()
 RETURNS TABLE(organization_id uuid, plan_slug text, plan_name text, limite_por_hora integer, override_aplicado boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT o.id,
         p.slug,
         p.name,
         public.api_org_quota(o.id),
         o.api_rate_limit_override IS NOT NULL
    FROM public.organizations o
    LEFT JOIN public.plans p ON p.id = o.plan_id
   WHERE public.is_org_member(o.id, auth.uid());
$function$

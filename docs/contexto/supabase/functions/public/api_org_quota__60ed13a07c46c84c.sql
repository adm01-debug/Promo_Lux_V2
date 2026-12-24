CREATE OR REPLACE FUNCTION public.api_org_quota(_org_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT o.api_rate_limit_override FROM public.organizations o WHERE o.id = _org_id),
    (SELECT p.api_rate_limit_per_hour
       FROM public.organizations o
       JOIN public.plans p ON p.id = o.plan_id
      WHERE o.id = _org_id
        AND p.ativo),
    600
  );
$function$

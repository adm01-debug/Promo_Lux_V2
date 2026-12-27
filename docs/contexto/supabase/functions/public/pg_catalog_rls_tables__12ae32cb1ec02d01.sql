CREATE OR REPLACE FUNCTION public.pg_catalog_rls_tables()
 RETURNS TABLE(table_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$ BEGIN PERFORM public.assert_service_or_platform_admin(); RETURN QUERY SELECT c.relname::text FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity=true ORDER BY c.relname; END; $function$

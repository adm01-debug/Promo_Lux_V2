CREATE OR REPLACE FUNCTION public.pg_catalog_rls_tables()
 RETURNS TABLE(table_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$ BEGIN IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso negado: requer papel de administrador'; END IF; RETURN QUERY SELECT c.relname::text FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity=true ORDER BY c.relname; END; $function$

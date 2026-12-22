CREATE OR REPLACE FUNCTION public.exposicao_de_visitante()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _legiveis text[];
  _com_escrita text[];
  _funcoes text[];
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Somente administrador da plataforma pode ver a exposicao de visitante'
      USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(array_agg(c.relname ORDER BY c.relname), '{}')
    INTO _legiveis
    FROM pg_class c
   WHERE c.relnamespace = 'public'::regnamespace
     AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
     AND has_table_privilege('anon', c.oid, 'SELECT');

  SELECT coalesce(array_agg(c.relname ORDER BY c.relname), '{}')
    INTO _com_escrita
    FROM pg_class c
   WHERE c.relnamespace = 'public'::regnamespace
     AND c.relkind IN ('r', 'v', 'm', 'p', 'f')
     AND (has_table_privilege('anon', c.oid, 'INSERT')
       OR has_table_privilege('anon', c.oid, 'UPDATE')
       OR has_table_privilege('anon', c.oid, 'DELETE')
       OR has_table_privilege('anon', c.oid, 'TRUNCATE'));

  SELECT coalesce(array_agg(p.proname ORDER BY p.proname), '{}')
    INTO _funcoes
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND has_function_privilege('anon', p.oid, 'EXECUTE');

  RETURN jsonb_build_object(
    'verificado_em', now(),
    'tabelas_legiveis', coalesce(array_length(_legiveis, 1), 0),
    'tabelas_legiveis_nomes', to_jsonb(_legiveis[1:50]),
    'tabelas_com_escrita', coalesce(array_length(_com_escrita, 1), 0),
    'tabelas_com_escrita_nomes', to_jsonb(_com_escrita[1:50]),
    'funcoes_publicas', to_jsonb(_funcoes)
  );
END;
$function$

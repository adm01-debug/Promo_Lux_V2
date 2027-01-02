CREATE OR REPLACE FUNCTION public.arquivar_linhas_apagadas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  INSERT INTO public.arquivo_de_linhas (tabela, linha)
  SELECT TG_TABLE_NAME, to_jsonb(a) FROM apagadas a;
  RETURN NULL;
END;
$function$

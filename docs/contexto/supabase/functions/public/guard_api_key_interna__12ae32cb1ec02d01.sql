CREATE OR REPLACE FUNCTION public.guard_api_key_interna()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.interna THEN
        RAISE EXCEPTION 'chave interna so pode ser marcada pelo servidor' USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.interna IS DISTINCT FROM OLD.interna
       OR (OLD.interna AND NEW.key_hash IS DISTINCT FROM OLD.key_hash) THEN
      RAISE EXCEPTION 'chave interna so pode ser alterada pelo servidor' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$

CREATE OR REPLACE FUNCTION public.audit_logs_append_only()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF current_setting('lux.audit_logs_purge', true) = 'on' THEN
    RETURN CASE TG_OP WHEN 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  RAISE EXCEPTION 'audit_logs e append-only: % nao e permitido (acao=%, id=%)',
    TG_OP,
    COALESCE(NEW.action, OLD.action),
    COALESCE(NEW.id, OLD.id)
    USING ERRCODE = 'insufficient_privilege',
          HINT = 'Para expurgo por retencao use public.prune_audit_logs().';
END;
$function$

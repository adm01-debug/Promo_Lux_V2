CREATE OR REPLACE FUNCTION public.exigir_aal2_admin()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.aal2_se_administrador() THEN
    -- O texto e casado pelo front (src/lib/mensagensDeErro.ts).
    RAISE EXCEPTION 'segundo fator obrigatorio para administradores'
      USING ERRCODE = '42501';
  END IF;
END;
$function$

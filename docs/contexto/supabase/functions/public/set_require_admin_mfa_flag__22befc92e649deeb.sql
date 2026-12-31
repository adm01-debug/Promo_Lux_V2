CREATE OR REPLACE FUNCTION public.set_require_admin_mfa_flag(_enabled boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _row public.feature_flags%ROWTYPE;
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas administrador da plataforma pode mudar a politica de MFA' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.feature_flags (flag_key, is_enabled, config)
  VALUES (
    'require_admin_mfa',
    COALESCE(_enabled, false),
    jsonb_build_object(
      'description', 'Etapa 153 — exige segundo fator cadastrado de quem tem papel admin (plataforma ou organizacao) antes de liberar o app.',
      'recovery', 'Desligar esta flag devolve o acesso ao administrador que perdeu o dispositivo.'
    )
  )
  ON CONFLICT (flag_key) DO UPDATE
    SET is_enabled = COALESCE(_enabled, false),
        updated_at = now()
  RETURNING * INTO _row;

  RETURN jsonb_build_object('flag_key', _row.flag_key, 'is_enabled', _row.is_enabled);
END;
$function$

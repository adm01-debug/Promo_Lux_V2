CREATE OR REPLACE FUNCTION public.accept_org_invite(_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_invite public.organization_invites;
  v_user uuid := auth.uid();
  v_email text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  SELECT * INTO v_invite
  FROM public.organization_invites
  WHERE token = _token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido';
  END IF;

  IF v_invite.revoked THEN
    RAISE EXCEPTION 'Convite revogado';
  END IF;

  IF v_invite.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Convite já utilizado';
  END IF;

  IF v_invite.expires_at < now() THEN
    RAISE EXCEPTION 'Convite expirado';
  END IF;

  -- A-005: o convite vale para uma pessoa, nao para quem tiver o link.
  IF v_invite.email IS NULL OR btrim(v_invite.email) = '' THEN
    RAISE EXCEPTION 'Convite antigo, sem e-mail: peça um convite novo ao administrador'
      USING ERRCODE = '42501';
  END IF;

  SELECT u.email INTO v_email FROM auth.users u WHERE u.id = v_user;

  IF v_email IS NULL OR lower(btrim(v_email)) <> lower(btrim(v_invite.email)) THEN
    RAISE EXCEPTION 'Este convite foi enviado para outro e-mail'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (v_invite.organization_id, v_user, v_invite.role)
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  UPDATE public.organization_invites
  SET accepted_by = v_user, accepted_at = now()
  WHERE id = v_invite.id;

  RETURN v_invite.organization_id;
END;
$function$

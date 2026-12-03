CREATE OR REPLACE FUNCTION public.accept_org_invite(_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_invite public.organization_invites; v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  SELECT * INTO v_invite FROM public.organization_invites WHERE token = _token FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Convite inválido'; END IF;
  IF v_invite.revoked THEN RAISE EXCEPTION 'Convite revogado'; END IF;
  IF v_invite.accepted_at IS NOT NULL THEN RAISE EXCEPTION 'Convite já utilizado'; END IF;
  IF v_invite.expires_at < now() THEN RAISE EXCEPTION 'Convite expirado'; END IF;
  INSERT INTO public.organization_members (organization_id, user_id, role) VALUES (v_invite.organization_id, v_user, v_invite.role) ON CONFLICT (organization_id, user_id) DO NOTHING;
  UPDATE public.organization_invites SET accepted_by = v_user, accepted_at = now() WHERE id = v_invite.id;
  RETURN v_invite.organization_id;
END;
$function$

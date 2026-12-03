CREATE OR REPLACE FUNCTION public.dismiss_next_best_action(_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_org uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT organization_id INTO v_org FROM public.next_best_actions WHERE id = _id;
  IF v_org IS NULL THEN
    RAISE EXCEPTION 'sugestao nao encontrada' USING ERRCODE = 'P0002';
  END IF;

  IF NOT public.is_org_member(v_org, v_uid) THEN
    RAISE EXCEPTION 'usuario nao pertence a organizacao' USING ERRCODE = '42501';
  END IF;

  UPDATE public.next_best_actions
     SET dismissed_at = now(), updated_at = now()
   WHERE id = _id AND dismissed_at IS NULL;

  RETURN true;
END;
$function$

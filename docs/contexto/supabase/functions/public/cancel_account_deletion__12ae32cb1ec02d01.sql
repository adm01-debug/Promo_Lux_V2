CREATE OR REPLACE FUNCTION public.cancel_account_deletion()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _req public.account_deletion_requests%ROWTYPE;
  _cancelados integer := 0;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO _req
  FROM public.account_deletion_requests
  WHERE user_id = _uid AND status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'nothing_to_cancel');
  END IF;

  UPDATE public.data_subject_requests
     SET status = 'rejected',
         rejection_reason = 'Cancelado pelo titular (pedido de exclusao de conta ' || _req.id::text || ').',
         updated_at = now()
   WHERE id = ANY (_req.dsar_request_ids)
     AND status IN ('pending', 'processing');

  GET DIAGNOSTICS _cancelados = ROW_COUNT;

  UPDATE public.account_deletion_requests
     SET status = 'cancelled', cancelled_at = now(), updated_at = now()
   WHERE id = _req.id;

  RETURN jsonb_build_object(
    'status', 'cancelled',
    'request_id', _req.id,
    'dsar_requests_cancelled', _cancelados
  );
END;
$function$

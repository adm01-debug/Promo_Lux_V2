CREATE OR REPLACE FUNCTION public.my_account_deletion_request()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _req public.account_deletion_requests%ROWTYPE;
  _pendentes integer;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO _req
  FROM public.account_deletion_requests
  WHERE user_id = _uid
  ORDER BY requested_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'none');
  END IF;

  SELECT count(*)::integer INTO _pendentes
  FROM public.data_subject_requests
  WHERE id = ANY (_req.dsar_request_ids)
    AND status IN ('pending', 'processing');

  -- Ciclo concluido: todas as organizacoes atenderam o erasure espelhado.
  IF _req.status = 'pending'
     AND coalesce(array_length(_req.dsar_request_ids, 1), 0) > 0
     AND _pendentes = 0 THEN
    UPDATE public.account_deletion_requests
       SET status = 'completed', completed_at = now(), updated_at = now()
     WHERE id = _req.id AND status = 'pending'
    RETURNING * INTO _req;
  END IF;

  RETURN jsonb_build_object(
    'status', _req.status,
    'request_id', _req.id,
    'requested_at', _req.requested_at,
    'due_at', _req.due_at,
    'cancelled_at', _req.cancelled_at,
    'completed_at', _req.completed_at,
    'organizations_notified', coalesce(array_length(_req.dsar_request_ids, 1), 0),
    'organizations_pending', _pendentes,
    'days_remaining', GREATEST(ceil(extract(epoch FROM (_req.due_at - now())) / 86400)::integer, 0)
  );
END;
$function$

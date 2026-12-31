CREATE OR REPLACE FUNCTION public.fulfill_dsar_request(_org_id uuid, _request_id uuid, _notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _req public.data_subject_requests%ROWTYPE;
  _payload jsonb;
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode atender pedido de titular' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO _req
  FROM public.data_subject_requests
  WHERE id = _request_id AND organization_id = _org_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido nao encontrado nesta organizacao' USING ERRCODE = 'P0002';
  END IF;

  IF _req.status = 'completed' THEN
    RETURN jsonb_build_object('status', 'already_completed', 'request_id', _request_id);
  END IF;

  IF _req.request_type = 'erasure' THEN
    _payload := public.erase_subject_data(
      _org_id := _org_id,
      _subject_email := _req.subject_email,
      _subject_user_id := _req.subject_user_id,
      _reason := 'dsar:' || _request_id::text,
      _subject_handles := _req.subject_handles,
      _subject_urls := _req.subject_urls
    );
  ELSE
    _payload := public.export_subject_data(
      _org_id := _org_id,
      _subject_email := _req.subject_email,
      _subject_user_id := _req.subject_user_id,
      _subject_handles := _req.subject_handles,
      _subject_urls := _req.subject_urls
    );
  END IF;

  UPDATE public.data_subject_requests
     SET status = 'completed',
         completed_at = now(),
         handled_by = auth.uid(),
         notes = coalesce(_notes, notes),
         result_summary = _payload,
         updated_at = now()
   WHERE id = _request_id;

  RETURN jsonb_build_object(
    'status', 'completed',
    'request_id', _request_id,
    'request_type', _req.request_type,
    'result', _payload
  );
END;
$function$

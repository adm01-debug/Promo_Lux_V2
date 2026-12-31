CREATE OR REPLACE FUNCTION public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text DEFAULT NULL::text, _subject_user_id uuid DEFAULT NULL::uuid, _legal_basis text DEFAULT NULL::text, _notes text DEFAULT NULL::text, _subject_handles text[] DEFAULT NULL::text[], _subject_urls text[] DEFAULT NULL::text[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _id uuid;
BEGIN
  PERFORM public.exigir_aal2_admin();
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode registrar pedido de titular' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.data_subject_requests (
    organization_id, request_type, subject_email, subject_name,
    subject_user_id, legal_basis, notes, due_at, subject_handles, subject_urls
  ) VALUES (
    _org_id, _request_type, lower(btrim(_subject_email)), _subject_name,
    _subject_user_id, _legal_basis, _notes, now() + interval '30 days',
    _subject_handles, _subject_urls
  )
  RETURNING id INTO _id;

  RETURN _id;
END;
$function$

CREATE OR REPLACE FUNCTION public.pii_scan(_org_id uuid)
 RETURNS TABLE(table_name text, column_name text, category text, rows_total bigint, rows_with_pii bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _targets text[][] := ARRAY[
    ['stakeholders', 'email', 'email'],
    ['stakeholders', 'phone', 'phone'],
    ['stakeholders', 'notes', 'email'],
    ['stakeholders', 'full_name', 'email'],
    ['lusha_contacts', 'email', 'email'],
    ['lusha_contacts', 'phone_raw', 'phone'],
    ['email_suppressions', 'email', 'email'],
    ['deal_activities', 'content', 'email'],
    ['deal_activities', 'title', 'email']
  ];
  _t text;
  _c text;
  _cat text;
  _pat text;
  _total bigint;
  _hit bigint;
  _i int;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode varrer PII' USING ERRCODE = '42501';
  END IF;

  FOR _i IN 1..array_length(_targets, 1) LOOP
    _t := _targets[_i][1];
    _c := _targets[_i][2];
    _cat := _targets[_i][3];

    CONTINUE WHEN NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.table_name = _t AND c.column_name = _c
    );

    _pat := public.pii_regex(_cat);

    EXECUTE format(
      'SELECT count(*), count(*) FILTER (WHERE %I ~* $1) FROM public.%I WHERE organization_id = $2',
      _c, _t
    ) INTO _total, _hit USING _pat, _org_id;

    table_name := _t;
    column_name := _c;
    category := _cat;
    rows_total := _total;
    rows_with_pii := _hit;
    RETURN NEXT;
  END LOOP;
END;
$function$

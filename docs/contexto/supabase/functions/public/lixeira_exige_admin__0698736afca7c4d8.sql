CREATE OR REPLACE FUNCTION public.lixeira_exige_admin(_org_id uuid, _tabela text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.lixeira_tabela_permitida(_tabela) THEN
    RAISE EXCEPTION 'tabela sem lixeira: %', _tabela USING ERRCODE = '22023';
  END IF;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'organizacao nao informada' USING ERRCODE = '22023';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao acessa a lixeira'
      USING ERRCODE = '42501';
  END IF;
END;
$function$

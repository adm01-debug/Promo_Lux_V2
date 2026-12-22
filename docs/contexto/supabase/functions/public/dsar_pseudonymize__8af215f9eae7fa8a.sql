CREATE OR REPLACE FUNCTION public._dsar_pseudonymize(_tbl text, _org_id uuid, _email text, _token text, _masked_email text, _cols jsonb, _match_col text DEFAULT 'email'::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _sets text;
  _n int := 0;
BEGIN
  -- A coluna de casamento entra em `format(%I)`, mas so depois de existir de
  -- fato na tabela: nome vindo de fora nunca vira identificador sem conferencia.
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = _tbl AND column_name = _match_col
  ) THEN
    RETURN 0;
  END IF;

  SELECT string_agg(format('%I = %s', c.col, c.expr), ', ' ORDER BY c.col)
    INTO _sets
  FROM (
    SELECT ic.column_name AS col,
           CASE
             WHEN ic.column_name = 'full_name' THEN quote_literal(_token)
             -- A coluna que identifica a pessoa fica com o e-mail mascarado,
             -- seja ela `email`, `from_email` ou `contact_email`.
             WHEN ic.column_name IN ('email', _match_col) THEN quote_literal(_masked_email)
             WHEN ic.is_nullable = 'YES' THEN 'NULL'
             -- Coluna NOT NULL nao aceita NULL: volta ao proprio default. Ex.:
             -- raw_lusha_payload, raw_leadcontact_email e raw_leadcontact_phone
             -- sao jsonb NOT NULL DEFAULT '{}'::jsonb.
             ELSE 'DEFAULT'
           END AS expr
    FROM jsonb_array_elements_text(_cols) AS k
    JOIN information_schema.columns ic
      ON ic.table_schema = 'public' AND ic.table_name = _tbl AND ic.column_name = k
    -- Coluna GENERATED ALWAYS (ex.: lusha_contacts.linkedin_public_id) nao pode ser escrita.
    WHERE ic.is_generated = 'NEVER'
  ) c;

  IF _sets IS NULL OR _sets = '' THEN
    RETURN 0;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = _tbl AND column_name = 'updated_at'
  ) THEN
    _sets := _sets || ', updated_at = now()';
  END IF;

  EXECUTE format(
    'UPDATE public.%I SET %s WHERE organization_id = $1 AND lower(%I) = $2',
    _tbl, _sets, _match_col
  ) USING _org_id, _email;

  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END;
$function$

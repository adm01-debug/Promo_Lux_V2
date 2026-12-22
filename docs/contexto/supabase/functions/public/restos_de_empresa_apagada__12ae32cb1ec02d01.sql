CREATE OR REPLACE FUNCTION public.restos_de_empresa_apagada()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _fk      record;
  _coluna  text;
  _qtd     bigint;
  _itens   jsonb := '[]'::jsonb;
  _total   bigint := 0;
BEGIN
  PERFORM public.assert_service_or_platform_admin();

  FOR _fk IN
    SELECT c.oid,
           c.conname,
           c.conrelid,
           c.conrelid::regclass::text AS tabela,
           c.convalidated,
           c.conkey
      FROM pg_constraint c
     WHERE c.contype = 'f'
       AND c.confrelid = 'public.organizations'::regclass
     ORDER BY c.conrelid::regclass::text
  LOOP
    SELECT a.attname INTO _coluna
      FROM unnest(_fk.conkey) AS k(attnum)
      JOIN pg_attribute a ON a.attrelid = _fk.conrelid AND a.attnum = k.attnum
     LIMIT 1;

    EXECUTE format(
      'SELECT count(*) FROM %s t WHERE t.%I IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = t.%I)',
      _fk.tabela, _coluna, _coluna
    ) INTO _qtd;

    IF _qtd > 0 OR NOT _fk.convalidated THEN
      _itens := _itens || jsonb_build_object(
        'tabela', _fk.tabela,
        'coluna', _coluna,
        'restos', _qtd,
        'chave_validada', _fk.convalidated,
        'constraint', _fk.conname
      );
    END IF;

    _total := _total + _qtd;
  END LOOP;

  RETURN jsonb_build_object(
    'verificado_em', now(),
    'restos_totais', _total,
    'tabelas_com_resto', (
      SELECT count(*) FROM jsonb_array_elements(_itens) i
       WHERE (i ->> 'restos')::bigint > 0
    ),
    'chaves_nao_validadas', (
      SELECT count(*) FROM jsonb_array_elements(_itens) i
       WHERE (i ->> 'chave_validada') = 'false'
    ),
    'detalhe', _itens
  );
END;
$function$

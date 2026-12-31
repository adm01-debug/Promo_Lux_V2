CREATE OR REPLACE FUNCTION public.limpar_restos_de_empresa_apagada(_confirmar boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _fk        record;
  _coluna    text;
  _afetadas  bigint;
  _itens     jsonb := '[]'::jsonb;
  _total     bigint := 0;
  _validadas int := 0;
BEGIN
  PERFORM public.exigir_aal2_admin();
  PERFORM public.assert_service_or_platform_admin();

  IF NOT _confirmar THEN
    RETURN jsonb_build_object(
      'confirmado', false,
      'aviso', 'Nada foi alterado. Chame de novo com _confirmar := true para limpar.',
      'previa', public.restos_de_empresa_apagada()
    );
  END IF;

  -- `audit_logs` e append-only: a trilha fica, so o ponteiro quebrado vira NULL.
  PERFORM set_config('lux.audit_logs_purge', 'on', true);

  FOR _fk IN
    SELECT c.oid, c.conname, c.conrelid, c.conrelid::regclass::text AS tabela,
           c.convalidated, c.conkey
      FROM pg_constraint c
     WHERE c.contype = 'f'
       AND c.confrelid = 'public.organizations'::regclass
     ORDER BY c.conrelid::regclass::text
  LOOP
    SELECT a.attname INTO _coluna
      FROM unnest(_fk.conkey) AS k(attnum)
      JOIN pg_attribute a ON a.attrelid = _fk.conrelid AND a.attnum = k.attnum
     LIMIT 1;

    IF _fk.tabela = 'audit_logs' THEN
      EXECUTE format(
        'UPDATE %s t SET %I = NULL WHERE t.%I IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = t.%I)',
        _fk.tabela, _coluna, _coluna, _coluna
      );
    ELSE
      EXECUTE format(
        'DELETE FROM %s t WHERE t.%I IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = t.%I)',
        _fk.tabela, _coluna, _coluna, _coluna
      );
    END IF;
    GET DIAGNOSTICS _afetadas = ROW_COUNT;

    IF _afetadas > 0 THEN
      _itens := _itens || jsonb_build_object(
        'tabela', _fk.tabela,
        'coluna', _coluna,
        'afetadas', _afetadas,
        'acao', CASE WHEN _fk.tabela = 'audit_logs' THEN 'ponteiro_anulado' ELSE 'removidas' END
      );
      _total := _total + _afetadas;
    END IF;

    -- Sem resto, a chave pode passar a valer para o passado tambem.
    IF NOT _fk.convalidated THEN
      BEGIN
        EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I', _fk.tabela, _fk.conname);
        _validadas := _validadas + 1;
      EXCEPTION WHEN others THEN
        _itens := _itens || jsonb_build_object(
          'tabela', _fk.tabela,
          'constraint', _fk.conname,
          'validacao_falhou', SQLERRM
        );
      END;
    END IF;
  END LOOP;

  PERFORM set_config('lux.audit_logs_purge', 'off', true);

  RETURN jsonb_build_object(
    'confirmado', true,
    'limpo_em', now(),
    'registros_afetados', _total,
    'chaves_validadas', _validadas,
    'detalhe', _itens
  );
END;
$function$

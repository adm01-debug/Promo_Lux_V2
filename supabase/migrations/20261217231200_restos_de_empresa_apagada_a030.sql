-- A-030: restos de empresa apagada deixam de ser invisiveis e ganham limpeza.
--
-- Causa: 35 chaves estrangeiras para `organizations` estao NOT VALID (medido no
-- Postgres descartavel; o snapshot de 12/12 registra o mesmo padrao em
-- producao). NOT VALID cobre linha nova, mas nunca checou a linha antiga: em
-- producao sobraram registros apontando para empresa que nao existe mais
-- (`20261207190000_auditoria_nao_derruba_a_escrita.sql:1-13` cita 12 contatos
-- Lusha e 310 registros de auditoria da org `…0099`). Isso e risco de LGPD e
-- distorce relatorio.
--
-- Correcao em duas pecas, as duas restritas a service_role ou admin de
-- plataforma:
--  1. `restos_de_empresa_apagada()` — so leitura: quantos restos existem, por
--     tabela. O dono ve o problema na tela.
--  2. `limpar_restos_de_empresa_apagada(_confirmar)` — com `false` (padrao) so
--     relata; com `true` limpa e depois valida as chaves estrangeiras que
--     ficaram sem resto.
--
-- `audit_logs` nao e apagada: a trilha fica, so o ponteiro quebrado vira NULL —
-- exatamente o que o gatilho `garante_org_existente_no_log` ja faz com linha
-- nova. A tabela e append-only, entao a limpeza usa a mesma chave de expurgo
-- de `prune_audit_logs()`.

CREATE OR REPLACE FUNCTION public.restos_de_empresa_apagada()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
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
$$;

COMMENT ON FUNCTION public.restos_de_empresa_apagada() IS
  'A-030: so leitura — conta, por tabela, os registros que apontam para empresa inexistente e diz quais chaves estrangeiras seguem NOT VALID.';

REVOKE ALL ON FUNCTION public.restos_de_empresa_apagada() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restos_de_empresa_apagada() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.limpar_restos_de_empresa_apagada(_confirmar boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
  _fk        record;
  _coluna    text;
  _afetadas  bigint;
  _itens     jsonb := '[]'::jsonb;
  _total     bigint := 0;
  _validadas int := 0;
BEGIN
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
$$;

COMMENT ON FUNCTION public.limpar_restos_de_empresa_apagada(boolean) IS
  'A-030: com _confirmar=false so mostra a previa; com true remove os restos (em audit_logs apenas anula o ponteiro, porque a trilha e append-only) e valida as chaves estrangeiras que ficaram limpas.';

REVOKE ALL ON FUNCTION public.limpar_restos_de_empresa_apagada(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.limpar_restos_de_empresa_apagada(boolean) TO authenticated, service_role;

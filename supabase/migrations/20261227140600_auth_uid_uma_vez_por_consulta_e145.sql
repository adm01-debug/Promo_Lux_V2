-- E145 (A-042): nas regras de acesso de companies, stakeholders, scrape_results,
-- audit_logs e notifications, auth.uid()/auth.role() passam para dentro de
-- (select ...), que o Postgres avalia uma vez por consulta em vez de a cada linha.
--
-- So o embrulho muda: a expressao parte do que esta no banco e nome, papel e
-- comando de cada regra ficam como estao (ALTER POLICY). deals fica para depois
-- da mudanca de visibilidade por registro (E106).
--
-- Volta atras: trocar "( SELECT auth.uid() AS uid)" por "auth.uid()" nas mesmas
-- regras, tambem por ALTER POLICY.

DO $$
DECLARE
  _p record;
  _expr text[];
  _i integer;
  _caminho text := current_setting('search_path');
BEGIN
  -- Sem caminho de busca o pg_policies devolve todo nome com o schema, e a
  -- expressao volta a ser lida sem ambiguidade.
  PERFORM set_config('search_path', '', true);

  FOR _p IN
    SELECT tablename, policyname, qual, with_check
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN ('companies', 'stakeholders', 'scrape_results', 'audit_logs', 'notifications')
       AND concat_ws(' ', qual, with_check) ~ 'auth\.(uid|role)\(\)'
  LOOP
    _expr := ARRAY[_p.qual, _p.with_check];
    FOR _i IN 1..2 LOOP
      -- guarda o que ja esta embrulhado, embrulha o resto e devolve.
      _expr[_i] := regexp_replace(_expr[_i],
        '\(\s*SELECT\s+auth\.(uid|role)\(\)(\s+AS\s+\w+)?\s*\)', '@@\1@@', 'gi');
      _expr[_i] := regexp_replace(_expr[_i], 'auth\.(uid|role)\(\)', '(SELECT auth.\1())', 'g');
      _expr[_i] := regexp_replace(_expr[_i], '@@(uid|role)@@', '(SELECT auth.\1())', 'g');
    END LOOP;

    BEGIN
      EXECUTE format('ALTER POLICY %I ON public.%I', _p.policyname, _p.tablename)
        || coalesce(' USING (' || _expr[1] || ')', '')
        || coalesce(' WITH CHECK (' || _expr[2] || ')', '');
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'E145: regra "%" de % nao alterada (%)', _p.policyname, _p.tablename, SQLERRM;
    END;
  END LOOP;

  PERFORM set_config('search_path', _caminho, true);
END;
$$;

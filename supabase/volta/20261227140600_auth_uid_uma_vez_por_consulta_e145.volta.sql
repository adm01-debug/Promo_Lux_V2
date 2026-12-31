-- Desfazer da E145 (20261227140600): nas regras de acesso de companies, stakeholders,
-- scrape_results, audit_logs e notifications, "( SELECT auth.uid() AS uid)" volta a ser
-- "auth.uid()" (e o mesmo para auth.role()), em ALTER POLICY: nome, papel e comando
-- continuam como estao, so a expressao muda.
--
-- A troca e a inversa exata da migration, inclusive a protecao do que ja estava embrulhado:
-- a expressao e lida do banco na hora, nunca de um texto fixo aqui.
\set ON_ERROR_STOP on
BEGIN;
DO $g$
DECLARE
  _p record;
  _expr text[];
  _i integer;
  _caminho text := current_setting('search_path');
BEGIN
  PERFORM set_config('search_path', '', true);

  FOR _p IN
    SELECT tablename, policyname, qual, with_check
      FROM pg_policies
     WHERE schemaname = 'public'
       AND concat_ws(' ', qual, with_check) ~ '\(\s*SELECT\s+(auth\.(uid|role)|aal2_se_administrador)\(\)'
  LOOP
    _expr := ARRAY[_p.qual, _p.with_check];
    FOR _i IN 1..2 LOOP
      -- Sem 'i': com a flag case-insensitive o \1 do Postgres devolve o texto
      -- do alvo com o case trocado e a expressao nao voltava a ser auth.uid().
      _expr[_i] := regexp_replace(_expr[_i],
        '\(\s*SELECT\s+auth\.(uid|role)\(\)(\s+AS\s+\w+)?\s*\)', 'auth.\1()', 'g');
      -- E011: aal2_se_administrador() tambem ficou embrulhada no segundo fator.
      _expr[_i] := regexp_replace(_expr[_i],
        '\(\s*SELECT\s+aal2_se_administrador\(\)(\s+AS\s+\w+)?\s*\)', 'aal2_se_administrador()', 'g');
    END LOOP;

    BEGIN
      EXECUTE format('ALTER POLICY %I ON public.%I', _p.policyname, _p.tablename)
        || coalesce(' USING (' || _expr[1] || ')', '')
        || coalesce(' WITH CHECK (' || _expr[2] || ')', '');
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'desfazer E145: regra "%" de % nao alterada (%)', _p.policyname, _p.tablename, SQLERRM;
    END;
  END LOOP;

  PERFORM set_config('search_path', _caminho, true);
END;
$g$;
COMMIT;

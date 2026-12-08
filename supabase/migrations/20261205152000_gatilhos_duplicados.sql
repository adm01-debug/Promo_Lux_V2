-- Correcao de 2026-12-05 (docs/auditoria-planejado/08-reverificacao-2026-12-05.md, §3).
--
-- O lote original (branch `claude/chore-db-lixeira-e-views`) trazia 30
-- `DROP TRIGGER IF EXISTS` cegos, agrupados "pelo nome mais antigo da
-- funcionalidade". Medido em producao antes de aplicar, ele apagava tambem o
-- ULTIMO gatilho de tres tabelas:
--
--   companies.trg_validate_ipc_score       -> validate_company_rating (unico)
--   profiles.trg_profiles_updated_at       -> update_updated_at_column (unico de profiles)
--   workflow_runs.trg_workflow_runs_notify -> notify_on_workflow_complete
--
-- Resultado seria regressao: score IPC deixaria de ser validado e
-- `profiles.updated_at` deixaria de ser mantido. Por isso esta versao nao
-- apaga por nome escolhido a dedo: apaga gatilho somente quando existe OUTRO
-- gatilho na MESMA tabela, para o MESMO evento e SEM clausula WHEN que executa
-- a MESMA funcao -- o unico caso em que a remocao nao tira funcionalidade. O
-- gatilho preservado e o de nome `trg_*` (padrao das migrations atuais).
--
-- Medido em producao em 2026-12-07: pares (tabela, funcao, evento) duplicados
-- sem WHEN = 0. Este bloco e idempotente: em banco ja limpo nao faz nada.

DO $$
DECLARE
  g record;
  v_mantido text;
  v_nome text;
BEGIN
  FOR g IN
    SELECT c.relname AS tabela,
           p.proname AS funcao,
           t.tgtype,
           count(*)  AS qtd
    FROM pg_trigger t
    JOIN pg_class c     ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p      ON p.oid = t.tgfoid
    WHERE n.nspname = 'public'
      AND NOT t.tgisinternal
      AND t.tgqual IS NULL            -- sem WHEN: o par dispara sempre
      AND t.tgenabled = 'O'           -- os dois ativos
    GROUP BY 1, 2, 3
    HAVING count(*) > 1
  LOOP
    -- Escolhe o que fica: nome trg_* primeiro, senao o alfabeticamente menor.
    SELECT t.tgname INTO v_mantido
    FROM pg_trigger t
    JOIN pg_class c     ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p      ON p.oid = t.tgfoid
    WHERE n.nspname = 'public'
      AND c.relname = g.tabela
      AND p.proname = g.funcao
      AND t.tgtype  = g.tgtype
      AND NOT t.tgisinternal
      AND t.tgqual IS NULL
      AND t.tgenabled = 'O'
    ORDER BY (t.tgname LIKE 'trg\_%') DESC, t.tgname
    LIMIT 1;

    FOR v_nome IN
      SELECT t.tgname
      FROM pg_trigger t
      JOIN pg_class c     ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_proc p      ON p.oid = t.tgfoid
      WHERE n.nspname = 'public'
        AND c.relname = g.tabela
        AND p.proname = g.funcao
        AND t.tgtype  = g.tgtype
        AND NOT t.tgisinternal
        AND t.tgqual IS NULL
        AND t.tgenabled = 'O'
        AND t.tgname <> v_mantido
    LOOP
      RAISE NOTICE 'trigger duplicado removido: %.% (executa %)', g.tabela, v_nome, g.funcao;
      EXECUTE format('DROP TRIGGER %I ON public.%I', v_nome, g.tabela);
    END LOOP;
  END LOOP;
END
$$;
-- =============================================================================
-- A-006 — Download do CSV de leads de outra empresa por caminho adivinhado
-- -----------------------------------------------------------------------------
-- Achado: `job_exports` tinha uma unica policy `FOR ALL` com `USING (auth.uid() =
-- user_id)` e sem WITH CHECK proprio, entao a coluna `file_url` era livre: o
-- usuario gravava na PROPRIA linha o caminho do arquivo de outra empresa e a
-- edge `export-scrape-job` baixava esse caminho com a service role, sem conferir
-- o dono do objeto.
--
-- Correcao no banco (a edge tambem passa a conferir, em `export-scrape-job`):
-- `file_url` so aceita o caminho canonico daquela propria linha —
-- `<user_id>/<job_id>/<id>.csv` — que e exatamente o que a edge grava ao subir o
-- arquivo. Caminho de outra pessoa deixa de caber na coluna.
--
-- A constraint entra como NOT VALID de proposito: vale para toda escrita nova
-- (inclusive pela service role) sem exigir que linhas antigas, de formato
-- desconhecido, sejam reescritas agora.
--
-- ⚠️ Merge em `main` aplica em producao pelo Supabase Branching.
-- =============================================================================

ALTER TABLE public.job_exports
  DROP CONSTRAINT IF EXISTS job_exports_file_url_canonico;

ALTER TABLE public.job_exports
  ADD CONSTRAINT job_exports_file_url_canonico
  CHECK (
    file_url IS NULL
    OR file_url = user_id::text || '/' || job_id::text || '/' || id::text || '.csv'
  ) NOT VALID;

COMMENT ON COLUMN public.job_exports.file_url IS
  'Caminho do CSV no bucket privado job-exports. So aceita o caminho canonico da propria linha (<user_id>/<job_id>/<id>.csv): sem isso daria para apontar para o arquivo de outra empresa (A-006).';

-- A policy unica virava WITH CHECK = USING, o que deixava `file_url` livre.
DROP POLICY IF EXISTS "Users can manage their own exports" ON public.job_exports;
DROP POLICY IF EXISTS "Dono le as proprias exportacoes" ON public.job_exports;
DROP POLICY IF EXISTS "Dono cria exportacao com caminho canonico" ON public.job_exports;
DROP POLICY IF EXISTS "Dono atualiza exportacao com caminho canonico" ON public.job_exports;
DROP POLICY IF EXISTS "Dono apaga as proprias exportacoes" ON public.job_exports;

CREATE POLICY "Dono le as proprias exportacoes" ON public.job_exports
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Dono cria exportacao com caminho canonico" ON public.job_exports
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      file_url IS NULL
      OR file_url = user_id::text || '/' || job_id::text || '/' || id::text || '.csv'
    )
  );

CREATE POLICY "Dono atualiza exportacao com caminho canonico" ON public.job_exports
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      file_url IS NULL
      OR file_url = user_id::text || '/' || job_id::text || '/' || id::text || '.csv'
    )
  );

CREATE POLICY "Dono apaga as proprias exportacoes" ON public.job_exports
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

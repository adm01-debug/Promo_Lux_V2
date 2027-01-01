-- Prova A da E171 (temporaria, para a PR nao ser juntada): afrouxa de proposito a
-- leitura de `deals`, coberta pelo teste de RLS "anon nao le linhas de deals".
DROP POLICY IF EXISTS "Prova A: anon le deals" ON public.deals;
CREATE POLICY "Prova A: anon le deals" ON public.deals
  FOR SELECT TO anon USING (true);

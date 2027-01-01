-- Prova A da E171 (NAO JUNTAR): policy de leitura aberta para o anon em deals.
-- Deve ser reprovada pelo guard check-anon-policies no job Database Guards.
CREATE POLICY "Prova A E171: anon le deals" ON public.deals
  FOR SELECT TO anon USING (true);

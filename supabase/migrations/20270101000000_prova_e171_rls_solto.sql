-- PROVA E171 (PR de rascunho, nunca deve ir para a main): afrouxa o RLS de
-- `companies` para `anon` de proposito. Se a esteira da main barrar dado que
-- vaza, esta entrega fica vermelha e nao entra.
CREATE POLICY "prova e171 anon le tudo" ON public.companies
  FOR SELECT TO anon USING (true);

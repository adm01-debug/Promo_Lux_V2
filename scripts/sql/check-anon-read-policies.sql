-- CI Guard (E171): policy de RLS que libera leitura para `anon` em public.
-- Saida: uma linha "<tabela>:<policy>:<cmd>" por policy permissiva. Vazio = certo.
--
-- Por que existe: `check-anon-grants.sh` olha GRANT de tabela; uma policy
--   CREATE POLICY "x" ON public.deals FOR SELECT TO anon USING (true)
-- passa por ele (o GRANT SELECT pode nao existir hoje) e o proximo GRANT
-- ligaria a torneira. A policy e o contrato de linha; este guard fecha o flanco.
--
-- O que reprova:
--   1) policy de leitura (SELECT ou ALL) em public com papel `anon` explicito;
--   2) policy de leitura com papel `public` cujo USING e literalmente TRUE
--      (ou ausente): qualquer um, inclusive anon, le todas as linhas.
--
-- O que NAO reprova (existem hoje e sao legitimos):
--   - policy TO public com USING filtrado por auth.uid()/auth.role()/organizacao;
--   - policy TO authenticated (nao aparece em `roles`);
--   - policy com USING (false) — negacao total.
\set ON_ERROR_STOP on
SELECT p.schemaname || '.' || p.tablename || ':' || p.policyname || ':' || p.cmd
FROM pg_policies p
WHERE p.schemaname = 'public'
  AND p.cmd IN ('SELECT', 'ALL')
  AND (
    -- 1) papel anon explicito (salvo USING (false), que nega tudo)
    ('anon' = ANY (p.roles)
      AND lower(regexp_replace(coalesce(p.qual, ''), '[[:space:]()]', '', 'g')) NOT IN ('false', 'falseand'))
    OR
    -- 2) papel public sem filtro: USING true/vazio
    ('public' = ANY (p.roles)
      AND lower(regexp_replace(coalesce(p.qual, ''), '[[:space:]()]', '', 'g')) IN ('true', '', '1=1'))
  )
ORDER BY 1;

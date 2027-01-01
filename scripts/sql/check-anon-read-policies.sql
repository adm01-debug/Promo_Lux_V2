-- CI Guard (E171): policy de RLS que libera leitura para `anon` (ou para
-- `public`, que inclui anon). Saida: uma linha "<tabela>:<policy>:<cmd>" por
-- policy permissiva. Vazio = contrato cumprido.
--
-- Por que existe: `check-anon-grants.sh` olha GRANT de tabela; uma policy
-- `FOR SELECT TO anon USING (true)` numa tabela onde anon ainda tem SELECT
-- (ou onde um GRANT aparecer depois) passa despercebida. A policy e o
-- contrato de linha; este guard fecha o flanco.
--
-- Policy com USING (false) (ou `USING ((false))`) nao libera nada e e aceita.
\set ON_ERROR_STOP on
SELECT p.schemaname || '.' || p.tablename || ':' || p.policyname || ':' || p.cmd
FROM pg_policies p
WHERE p.schemaname = 'public'
  AND p.cmd IN ('SELECT', 'ALL')
  AND (
    'anon' = ANY (p.roles)
    OR 'public' = ANY (p.roles)
  )
  -- USING (false) e negacao total: nao libera leitura.
  AND coalesce(regexp_replace(coalesce(p.qual, ''), '[[:space:]()]', '', 'g'), '') NOT IN ('false', '')
ORDER BY 1;

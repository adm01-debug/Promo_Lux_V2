-- Achado 2026-12-13: `organization_members` e a unica tabela de vinculo
-- usuario<->organizacao de `public` sem FK para `auth.users` (23 outras
-- tabelas ja declaram, e `profiles`, `user_roles` e `stakeholders` usam
-- ON DELETE CASCADE). Sem essa FK nada impedia membro apontar para usuario
-- inexistente -- e ha 6 linhas nesse estado.
--
-- Medido em producao: 8 linhas em `organization_members`; 6 delas tem o
-- `user_id` ausente de `auth.users` e **tambem** o `organization_id` ausente
-- de `organizations` (criadas em 2026-05-14 x3, 2026-05-29 x2, 2026-10-15 x1),
-- residuo anterior a FK de organizacao. A FK de org ja barra insert orfao hoje:
-- testado com insert e rollback, devolve 23503.
--
-- A limpeza vem antes da FK de proposito -- ADD CONSTRAINT em tabela com linha
-- invalida falharia. Sao restos: nenhum desses `user_id` existe em `auth.users`,
-- logo ninguem consegue autenticar com eles e nada de negocio e perdido. Mesmo
-- tratamento para o unico `profiles` na mesma situacao (2026-10-15), que
-- nenhuma FK referencia.
DELETE FROM public.organization_members m
 WHERE NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = m.organization_id)
    OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = m.user_id);

DELETE FROM public.profiles p
 WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.id);

-- Idempotente: a constraint so entra se ainda nao existir.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'organization_members_user_id_fkey'
       AND conrelid = 'public.organization_members'::regclass
  ) THEN
    ALTER TABLE public.organization_members
      ADD CONSTRAINT organization_members_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;

-- VALIDATE em constraint ja validada e no-op, entao rodar de novo nao quebra.
ALTER TABLE public.organization_members
  VALIDATE CONSTRAINT organization_members_user_id_fkey;

ALTER TABLE public.organization_members
  VALIDATE CONSTRAINT organization_members_organization_id_fkey;

-- Item O2 (05-integracoes-lgpd.md): o indice unico que o upsert do Oracle usa nao
-- sobrevive a um replay limpo do historico.
--
-- Cadeia medida em 2026-12-12:
--   1. 20260715164721_...sql:21-23 cria `lusha_contacts_org_linkedin_uk` como
--      indice unico PARCIAL (WHERE linkedin_public_id IS NOT NULL).
--   2. 20261205220000_indice_unico_linkedin_public_id.sql tenta cria-lo total, mas
--      o guard dela e `IF NOT EXISTS (indexname exists)` -- no replay o nome ja
--      existe (criado no passo 1), entao ela NAO faz nada.
--   3. Nenhuma migration faz DROP do indice parcial.
-- Resultado: replay do zero termina com o indice parcial e todo upsert
-- `onConflict: "organization_id,linkedin_public_id"` falha com
--   42P10: there is no unique or exclusion constraint matching the ON CONFLICT
-- specification.
-- Producao esta correta (indice total, corrigido a mao) -- ou seja, o banco real e
-- o historico divergem, e CI/staging/ambiente novo quebram.
--
-- Esta migration fecha a divergencia: se o indice existir e for parcial, troca pelo
-- total; se nao existir, cria. Unico indice total tambem aceita varias linhas com
-- linkedin_public_id NULL (NULLs sao distintos em UNIQUE), entao o indice parcial
-- para linhas sem LinkedIn (lusha_contacts_org_name_title_no_li_uk) segue intacto.
-- Guardado contra duplicatas preexistentes: emite NOTICE em vez de abortar o deploy.
-- =============================================================================

DO $drift$
DECLARE
  v_def   text;
  v_dups  integer;
BEGIN
  SELECT pg_get_indexdef(c.oid)
    INTO v_def
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public'
     AND c.relname = 'lusha_contacts_org_linkedin_uk';

  IF v_def IS NOT NULL AND position(' WHERE ' in v_def) = 0 THEN
    RAISE NOTICE 'lusha_contacts_org_linkedin_uk ja e total; nada a fazer';
    RETURN;
  END IF;

  SELECT count(*) INTO v_dups
    FROM (
      SELECT organization_id, linkedin_public_id
        FROM public.lusha_contacts
       WHERE linkedin_public_id IS NOT NULL
       GROUP BY 1, 2
      HAVING count(*) > 1
    ) d;

  IF v_dups > 0 THEN
    RAISE NOTICE 'lusha_contacts_org_linkedin_uk nao trocado: % par(es) duplicado(s)', v_dups;
    RETURN;
  END IF;

  IF v_def IS NOT NULL THEN
    EXECUTE 'DROP INDEX public.lusha_contacts_org_linkedin_uk';
  END IF;

  EXECUTE 'CREATE UNIQUE INDEX lusha_contacts_org_linkedin_uk '
       || 'ON public.lusha_contacts (organization_id, linkedin_public_id)';
  RAISE NOTICE 'lusha_contacts_org_linkedin_uk (re)criado como indice unico total';
END
$drift$;

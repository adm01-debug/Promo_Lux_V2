-- Item 44 da reverificacao de 2026-12-05.
--
-- `lusha-search/index.ts` grava com `onConflict: "organization_id,linkedin_public_id"`.
-- O Supabase traduz isso para `ON CONFLICT (organization_id, linkedin_public_id)`,
-- que so funciona com um indice UNIQUE cobrindo exatamente essas colunas.
--
-- Em producao o indice existe:
--   lusha_contacts_org_linkedin_uk UNIQUE (organization_id, linkedin_public_id)
-- mas nenhuma migration o cria. Um replay do historico (banco novo, CI,
-- ambiente de staging) sobe sem ele e todo `lusha-search` passa a falhar com
--   42P10: there is no unique or exclusion constraint matching the ON CONFLICT
-- specification.
--
-- `linkedin_public_id` e coluna GENERATED a partir de `linkedin_url`; o indice
-- e TOTAL (sem WHERE), igual ao de producao. Guardado contra duplicatas
-- preexistentes: se houver conflito, emite NOTICE em vez de abortar o deploy.

DO $drift$
DECLARE
  v_dups integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'lusha_contacts_org_linkedin_uk'
  ) THEN
    SELECT count(*) INTO v_dups FROM (
      SELECT organization_id, linkedin_public_id
      FROM public.lusha_contacts
      WHERE linkedin_public_id IS NOT NULL
      GROUP BY 1, 2 HAVING count(*) > 1
    ) d;

    IF v_dups = 0 THEN
      CREATE UNIQUE INDEX lusha_contacts_org_linkedin_uk
        ON public.lusha_contacts (organization_id, linkedin_public_id);
      RAISE NOTICE 'lusha_contacts_org_linkedin_uk criado';
    ELSE
      RAISE NOTICE 'lusha_contacts_org_linkedin_uk nao criado: % par(es) duplicado(s) em lusha_contacts', v_dups;
    END IF;
  END IF;
END
$drift$;

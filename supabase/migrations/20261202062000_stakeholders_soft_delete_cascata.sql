-- =========================================================================
-- ETAPA 131 (G31-5): contatos de empresa excluida saem da busca.
--
-- Problema: `public.stakeholders` guarda nome, e-mail e telefone de pessoas e
-- NAO tinha coluna de exclusao. A exclusao de empresa e reversivel (UPDATE
-- `deleted_at`), entao a chave estrangeira
-- `stakeholders_company_id_fkey ... ON DELETE CASCADE` nunca dispara: os
-- contatos continuavam aparecendo em `StakeholderFinderView` e na paleta de
-- comandos (`CommandPalette.tsx:45`) depois de a empresa ir para a lixeira.
--
-- As duas opcoes que a etapa manda apresentar ao dono:
--   (a) marcar os contatos junto com a empresa (`deleted_at`, por gatilho):
--       reversivel, preserva historico, restaurar a empresa traz os contatos.
--   (b) apagar os contatos de fato quando a empresa e excluida: melhor sob a
--       otica de LGPD, porem IRREVERSIVEL.
--
-- Implementada a (a). A (b) apaga dado pessoal sem volta e, por AGENTS.md,
-- exige confirmacao explicita do dono -- fica registrada na PR como escolha
-- dele, com o caminho pronto (trocar o UPDATE do gatilho por DELETE).
--
-- Idempotente: ADD COLUMN IF NOT EXISTS, CREATE INDEX IF NOT EXISTS,
-- CREATE OR REPLACE FUNCTION/TRIGGER.
-- =========================================================================

ALTER TABLE public.stakeholders
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

COMMENT ON COLUMN public.stakeholders.deleted_at IS
  'Etapa 131: preenchido junto com a empresa (gatilho em companies). Nao ha tela de lixeira de contato: ele volta quando a empresa e restaurada.';

CREATE INDEX IF NOT EXISTS idx_stakeholders_company_vivos
  ON public.stakeholders(company_id)
  WHERE deleted_at IS NULL;

-- Propaga a exclusao reversivel da empresa para os contatos dela, e desfaz na
-- restauracao. So volta o contato que saiu NAQUELA exclusao (mesmo instante em
-- `deleted_at`), para nao ressuscitar contato excluido em outro momento.
CREATE OR REPLACE FUNCTION public.propaga_soft_delete_stakeholders()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NEW.deleted_at
     WHERE company_id = NEW.id
       AND deleted_at IS NULL;
  ELSIF NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NULL
     WHERE company_id = NEW.id
       AND deleted_at = OLD.deleted_at;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_companies_propaga_soft_delete
  AFTER UPDATE OF deleted_at ON public.companies
  FOR EACH ROW
  WHEN (OLD.deleted_at IS DISTINCT FROM NEW.deleted_at)
  EXECUTE FUNCTION public.propaga_soft_delete_stakeholders();

-- Contato inserido DEPOIS de a empresa ir para a lixeira (enriquecimento que
-- roda em fila, importacao atrasada) ja nasce marcado -- senao reapareceria na
-- busca sem a empresa dele.
CREATE OR REPLACE FUNCTION public.herda_soft_delete_da_empresa()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.deleted_at IS NULL AND NEW.company_id IS NOT NULL THEN
    SELECT c.deleted_at INTO NEW.deleted_at
      FROM public.companies c
     WHERE c.id = NEW.company_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_stakeholders_herda_soft_delete
  BEFORE INSERT ON public.stakeholders
  FOR EACH ROW
  EXECUTE FUNCTION public.herda_soft_delete_da_empresa();

-- Alinha o que ja esta na lixeira: contato de empresa excluida antes desta
-- migration tambem sai da busca.
UPDATE public.stakeholders s
   SET deleted_at = c.deleted_at
  FROM public.companies c
 WHERE c.id = s.company_id
   AND c.deleted_at IS NOT NULL
   AND s.deleted_at IS NULL;

-- Leitura esconde os excluidos (mesmo padrao da etapa 130).
DROP POLICY IF EXISTS "Members view stakeholders" ON public.stakeholders;

CREATE POLICY "Members view stakeholders"
  ON public.stakeholders
  FOR SELECT
  TO authenticated
  USING (
    is_org_member(organization_id, auth.uid())
    AND deleted_at IS NULL
  );

-- Reverter: DROP TRIGGER trg_companies_propaga_soft_delete ON public.companies;
--           DROP TRIGGER trg_stakeholders_herda_soft_delete ON public.stakeholders;
--           DROP FUNCTION public.herda_soft_delete_da_empresa();
--           DROP FUNCTION public.propaga_soft_delete_stakeholders();
--           recriar a policy sem `AND deleted_at IS NULL`;
--           ALTER TABLE public.stakeholders DROP COLUMN deleted_at;

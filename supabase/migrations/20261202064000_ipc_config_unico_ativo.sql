-- =========================================================================
-- ETAPA 194 (G5-1): um unico perfil de cliente ideal ativo por organizacao.
--
-- Problema: `src/hooks/useICPConfig.ts:88` desativava os outros perfis com
-- `.neq("id", id)` SEM conferir o erro e depois ativava o escolhido, em duas
-- operacoes separadas. Se a primeira falhasse (RLS, rede, concorrencia),
-- ficavam DOIS perfis ativos e a pontuacao passava a depender de qual fosse
-- lido primeiro (`activeConfig = configs.find(c => c.is_active)`).
--
-- Correcao no banco, que e onde a garantia vale para qualquer caminho de
-- escrita (tela, edge function, API, SQL direto):
--   1. corrige o dado existente: se houver mais de um ativo na organizacao,
--      fica o de `updated_at` mais recente;
--   2. indice unico parcial: o banco recusa um segundo ativo;
--   3. gatilho BEFORE: ativar um perfil desativa os demais da MESMA
--      organizacao na mesma instrucao -- uma transacao, sem janela de dois
--      ativos e sem o cliente precisar de duas chamadas.
--
-- O gatilho tem de ser BEFORE: o indice unico e verificado na escrita da
-- linha, entao desativar os outros depois (AFTER) ja chegaria tarde.
-- Recursao nao e problema: a desativacao entra com `is_active = false` e o
-- gatilho nao faz nada nesse caso.
--
-- Idempotente: CREATE INDEX IF NOT EXISTS + CREATE OR REPLACE FUNCTION/TRIGGER.
-- =========================================================================

-- 1. Dado existente: um ativo por organizacao (o mais recente).
WITH ranqueados AS (
  SELECT id,
         row_number() OVER (
           PARTITION BY organization_id
           ORDER BY updated_at DESC, created_at DESC, id
         ) AS pos
    FROM public.ipc_config
   WHERE is_active
)
UPDATE public.ipc_config c
   SET is_active = false
  FROM ranqueados r
 WHERE r.id = c.id
   AND r.pos > 1;

-- 2. Invariante no banco.
CREATE UNIQUE INDEX IF NOT EXISTS ipc_config_um_ativo_por_org
  ON public.ipc_config(organization_id)
  WHERE is_active;

COMMENT ON INDEX public.ipc_config_um_ativo_por_org IS
  'Etapa 194: no maximo um perfil de cliente ideal ativo por organizacao.';

-- 3. Troca atomica do ativo.
CREATE OR REPLACE FUNCTION public.ipc_config_unico_ativo()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF COALESCE(NEW.is_active, false) THEN
    UPDATE public.ipc_config
       SET is_active = false,
           updated_at = now()
     WHERE organization_id = NEW.organization_id
       AND is_active
       AND id <> NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_ipc_config_unico_ativo
  BEFORE INSERT OR UPDATE OF is_active ON public.ipc_config
  FOR EACH ROW
  EXECUTE FUNCTION public.ipc_config_unico_ativo();

-- Reverter: DROP TRIGGER trg_ipc_config_unico_ativo ON public.ipc_config;
--           DROP FUNCTION public.ipc_config_unico_ativo();
--           DROP INDEX public.ipc_config_um_ativo_por_org;

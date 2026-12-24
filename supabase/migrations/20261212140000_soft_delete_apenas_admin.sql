-- 129 (docs/arquitetura-planejado/04-PLANO.md:2062): "so admin muda deleted_at".
--
-- Hoje as politicas de UPDATE nao falam de `deleted_at`: quem tem papel na
-- tabela (SDR+ em companies/deals/campaigns/stakeholders/workflows, membro em
-- email_templates/incidents/email_suppressions, dono em scheduled_reports)
-- pode tanto excluir quanto RESTAURAR qualquer linha, inclusive uma que um
-- admin excluiu. RLS nao resolve isso porque USING/WITH CHECK nao enxergam
-- OLD/NEW: nao existe policy "permita isto so quando aquela coluna mudar".
--
-- A guarda abaixo separa os dois movimentos para nao regredir o botao Excluir
-- (CompaniesView/CampaignsView usam soft delete como SDR):
--   *  deleted_at  NULL -> nao-nulo   = excluir        -> permitido a quem ja
--                                        podia atualizar a linha (RLS decide)
--   *  deleted_at  nao-nulo -> outro  = restaurar ou
--                                        reescrever a data -> SO admin
--
-- Chamadas sem JWT (service_role, cron, purge-soft-deleted) seguem livres: a
-- rotina de expurgo precisa apagar de verdade e nao tem auth.uid().

CREATE OR REPLACE FUNCTION public.guard_soft_delete_apenas_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  -- Sem mudanca de deleted_at: nada a guardar.
  IF NEW.deleted_at IS NOT DISTINCT FROM OLD.deleted_at THEN
    RETURN NEW;
  END IF;

  -- Exclusao (NULL -> data): mesmo privilegio que ja existia via RLS.
  IF OLD.deleted_at IS NULL THEN
    RETURN NEW;
  END IF;

  -- Daqui para baixo a linha ja estava na lixeira: restaurar ou reescrever a
  -- data e ato administrativo. Sem JWT = service_role/cron.
  --
  -- R1.7: `excluir_workspace` reescreve a data de linhas que ja estao na
  -- lixeira (o `deleted_at is null` do lote so pega as que nao estavam). O
  -- GUC de transacao e a saida para essa RPC; a regra nao muda em nenhuma
  -- outra via.
  IF auth.uid() IS NULL OR current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF NOT public.has_org_role(NEW.organization_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION
      'somente admin pode restaurar ou alterar a exclusao de um registro na lixeira (tabela %)',
      TG_TABLE_NAME
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.guard_soft_delete_apenas_admin() IS
  'Excluir (NULL -> data) segue a RLS da tabela; restaurar ou reescrever deleted_at exige papel admin na organizacao. Sem JWT (service_role/cron) passa.';

REVOKE ALL ON FUNCTION public.guard_soft_delete_apenas_admin() FROM PUBLIC;

DO $$
DECLARE
  v_tbl text;
  v_tabelas text[] := ARRAY[
    'api_keys',
    'campaigns',
    'companies',
    'deals',
    'email_accounts',
    'email_suppressions',
    'email_templates',
    'incidents',
    'organization_members',
    'scheduled_reports',
    'stakeholders',
    'webhooks',
    'workflows'
  ];
BEGIN
  FOREACH v_tbl IN ARRAY v_tabelas LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS guard_soft_delete_apenas_admin ON public.%I', v_tbl);
    EXECUTE format(
      'CREATE TRIGGER guard_soft_delete_apenas_admin
         BEFORE UPDATE OF deleted_at ON public.%I
         FOR EACH ROW
         EXECUTE FUNCTION public.guard_soft_delete_apenas_admin()',
      v_tbl
    );
  END LOOP;
END;
$$;

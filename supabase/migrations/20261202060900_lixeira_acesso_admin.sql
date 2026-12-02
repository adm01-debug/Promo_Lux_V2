-- =========================================================================
-- ETAPA 130 (G20-4, G1-1) -- parte 1 de 2: acesso de administrador a lixeira.
--
-- As migrations seguintes (20261202061000..20261202061800) acrescentam
-- `deleted_at IS NULL` as politicas de leitura das nove tabelas com exclusao
-- reversivel. Isso resolve o achado (registro excluido deixa de aparecer em
-- qualquer consulta, mesmo fora do wrapper do navegador) mas quebraria a tela
-- de lixeira, por um detalhe de RLS que foi medido antes de escrever isto:
--
--   com politica de SELECT filtrando `deleted_at IS NULL`, o
--   `UPDATE ... WHERE id = $1` da restauracao afeta ZERO linhas -- o Postgres
--   aplica as politicas de SELECT quando o comando tem WHERE sobre colunas da
--   tabela. Medido em Postgres 16 com as 305 migrations aplicadas:
--   `UPDATE 0` com a politica filtrada, `UPDATE 1` sem o filtro.
--
-- Nao da para resolver com uma segunda politica permissiva de leitura: as
-- politicas permissivas se somam (OR), entao qualquer politica que mostre o
-- excluido ao administrador o traria de volta para a listagem normal dele --
-- exatamente o que a etapa manda esconder.
--
-- Por isso a lixeira passa a ter uma via propria: tres funcoes SECURITY
-- DEFINER, restritas a administrador da organizacao (`has_org_role(...,
-- 'admin')`, o mesmo papel que a etapa 129 exige para excluir e restaurar).
-- O gatilho `enforce_soft_delete_admin_only` (etapa 129) continua valendo
-- dentro delas: SECURITY DEFINER nao troca `auth.uid()`.
--
-- Consumidor: `src/integrations/supabase/withOrg.ts` (`db.trash`, `db.restore`,
-- `db.hardDelete`), usado por `src/components/lux/RecycleBinView.tsx`.
-- =========================================================================

-- Tabelas que a lixeira pode ler. Tem `deleted_at` + `organization_id` + `id`
-- uuid. `organization_members`, `email_templates`, `incidents` e
-- `scheduled_reports` tambem tem `deleted_at`, mas nao tem tela de lixeira:
-- ficam de fora de proposito, para a funcao nao virar leitura generica.
CREATE OR REPLACE FUNCTION public.lixeira_tabela_permitida(_tabela text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks'
  );
$$;

-- Guarda comum: autenticado + administrador da organizacao + tabela da lista.
CREATE OR REPLACE FUNCTION public.lixeira_exige_admin(_org_id uuid, _tabela text)
RETURNS void
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.lixeira_tabela_permitida(_tabela) THEN
    RAISE EXCEPTION 'tabela sem lixeira: %', _tabela USING ERRCODE = '22023';
  END IF;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'organizacao nao informada' USING ERRCODE = '22023';
  END IF;
  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao acessa a lixeira'
      USING ERRCODE = '42501';
  END IF;
END;
$$;

-- Lista os registros na lixeira de uma tabela. `_coluna_rotulo` vem de
-- `TRASH_LABEL_COLUMN` (withOrg.ts) e e conferida contra o catalogo antes de
-- entrar no SQL dinamico: so coluna de texto da propria tabela passa.
CREATE OR REPLACE FUNCTION public.lixeira_listar(
  _org_id uuid,
  _tabela text,
  _coluna_rotulo text,
  _limite integer DEFAULT 200
)
RETURNS TABLE (id uuid, rotulo text, deleted_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
     WHERE c.table_schema = 'public'
       AND c.table_name   = _tabela
       AND c.column_name  = _coluna_rotulo
       AND c.data_type IN ('text','character varying','character')
  ) THEN
    RAISE EXCEPTION 'coluna de rotulo invalida para %: %', _tabela, _coluna_rotulo
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY EXECUTE format(
    'SELECT t.id, t.%I::text, t.deleted_at
       FROM public.%I t
      WHERE t.organization_id = $1
        AND t.deleted_at IS NOT NULL
      ORDER BY t.deleted_at DESC
      LIMIT $2',
    _coluna_rotulo, _tabela
  ) USING _org_id, LEAST(GREATEST(COALESCE(_limite, 200), 1), 1000);
END;
$$;

-- Restaura (deleted_at = NULL). O gatilho da etapa 129 ainda confere o papel.
CREATE OR REPLACE FUNCTION public.lixeira_restaurar(
  _org_id uuid,
  _tabela text,
  _id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_linhas integer;
BEGIN
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  EXECUTE format(
    'UPDATE public.%I SET deleted_at = NULL
      WHERE id = $1 AND organization_id = $2 AND deleted_at IS NOT NULL',
    _tabela
  ) USING _id, _org_id;

  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  RETURN v_linhas;
END;
$$;

-- Exclusao definitiva: so o que ja esta na lixeira.
CREATE OR REPLACE FUNCTION public.lixeira_excluir_definitivo(
  _org_id uuid,
  _tabela text,
  _id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_linhas integer;
BEGIN
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  EXECUTE format(
    'DELETE FROM public.%I
      WHERE id = $1 AND organization_id = $2 AND deleted_at IS NOT NULL',
    _tabela
  ) USING _id, _org_id;

  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  RETURN v_linhas;
END;
$$;

REVOKE ALL ON FUNCTION public.lixeira_listar(uuid, text, text, integer) FROM public;
REVOKE ALL ON FUNCTION public.lixeira_restaurar(uuid, text, uuid) FROM public;
REVOKE ALL ON FUNCTION public.lixeira_excluir_definitivo(uuid, text, uuid) FROM public;
REVOKE ALL ON FUNCTION public.lixeira_exige_admin(uuid, text) FROM public;
REVOKE ALL ON FUNCTION public.lixeira_tabela_permitida(text) FROM public;

GRANT EXECUTE ON FUNCTION public.lixeira_listar(uuid, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lixeira_restaurar(uuid, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lixeira_excluir_definitivo(uuid, text, uuid) TO authenticated;

-- Reverter: DROP FUNCTION das cinco funcoes acima (a tela de lixeira volta a
-- depender das politicas de leitura sem filtro, como antes da etapa 130).

-- ─────────────────────────────────────────────────────────────────────────────
-- BI embutido (gap F8: "embedded BI") — ultimo item do bloco Export/relatorios.
--
-- Faltava o caminho que nao seja export de arquivo: o cliente quer um painel no
-- site dele, mostrando os mesmos numeros. Aqui ficam os tokens publicos de
-- embed por organizacao; a renderizacao e a rota `/embed/bi` do app e os dados
-- vem da edge `bi-embed`, que reaproveita `public-api/reports.ts`.
--
-- Regras:
--   * o token e uma credencial de leitura: guardamos apenas o hash SHA-256, com
--     prefixo humano para o admin reconhecer a linha na lista;
--   * so admin da organizacao cria, revoga e enxerga tokens (manager e member
--     veem o painel funcionando, nao a chave);
--   * `resolve_bi_embed_token` e SECURITY DEFINER porque a edge roda com
--     service_role mas o embed e anonimo: a funcao valida active/expira e
--     incrementa uso atomicamente, sem devolver o hash;
--   * revogar = `active = false` (soft): o historico de ultimo uso continua
--     auditavel, e reativar e um UPDATE.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.bi_embed_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  token_prefix text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  allowed_reports text[] NOT NULL DEFAULT ARRAY[
    'summary', 'funnel', 'sectors', 'sources', 'campaigns', 'scrapes', 'workflows'
  ]::text[],
  active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  last_used_at timestamptz,
  views bigint NOT NULL DEFAULT 0,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_bi_embed_tokens_org
  ON public.bi_embed_tokens (organization_id) WHERE deleted_at IS NULL;

ALTER TABLE public.bi_embed_tokens ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bi_embed_tokens TO authenticated;
GRANT ALL ON public.bi_embed_tokens TO service_role;
REVOKE ALL ON public.bi_embed_tokens FROM anon, PUBLIC;

DROP POLICY IF EXISTS "bi_embed_tokens_admin_select" ON public.bi_embed_tokens;
CREATE POLICY "bi_embed_tokens_admin_select"
  ON public.bi_embed_tokens FOR SELECT TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "bi_embed_tokens_admin_insert" ON public.bi_embed_tokens;
CREATE POLICY "bi_embed_tokens_admin_insert"
  ON public.bi_embed_tokens FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "bi_embed_tokens_admin_update" ON public.bi_embed_tokens;
CREATE POLICY "bi_embed_tokens_admin_update"
  ON public.bi_embed_tokens FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "bi_embed_tokens_admin_delete" ON public.bi_embed_tokens;
CREATE POLICY "bi_embed_tokens_admin_delete"
  ON public.bi_embed_tokens FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS trg_bi_embed_tokens_updated_at ON public.bi_embed_tokens;
CREATE TRIGGER trg_bi_embed_tokens_updated_at
  BEFORE UPDATE ON public.bi_embed_tokens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.bi_embed_tokens IS
  'Tokens publicos de BI embutido por organizacao. Somente o hash SHA-256 e guardado; a edge bi-embed troca o token por dados agregados somente-leitura.';

-- Resolve o token em uma chamada e conta o uso. Devolve nada quando o token nao
-- existe, esta revogado, expirou ou foi apagado — o chamador trata 404 generico,
-- sem distinguir "nao existe" de "revogado" (evita oraculo de tokens).
CREATE OR REPLACE FUNCTION public.resolve_bi_embed_token(_token_hash text)
RETURNS TABLE (organization_id uuid, allowed_reports text[])
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF _token_hash IS NULL OR length(_token_hash) < 32 THEN
    RETURN;
  END IF;

  RETURN QUERY
  UPDATE public.bi_embed_tokens t
     SET last_used_at = now(),
         views = t.views + 1
   WHERE t.token_hash = _token_hash
     AND t.active
     AND t.deleted_at IS NULL
     AND (t.expires_at IS NULL OR t.expires_at > now())
  RETURNING t.organization_id, t.allowed_reports;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_bi_embed_token(text) FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_bi_embed_token(text) TO service_role;

COMMENT ON FUNCTION public.resolve_bi_embed_token(text) IS
  'Valida um token de BI embutido e incrementa o contador de uso. SECURITY DEFINER: a edge roda com service_role e o embed e anonimo.';
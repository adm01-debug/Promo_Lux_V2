-- Lote de correcoes de exposicao achadas na reverificacao de 2026-12-05
-- (docs/auditoria-planejado/08-reverificacao-2026-12-05.md, §2).

-- 1) Chave de API excluida continuava autenticando.
-- `api_keys` tem `deleted_at` (lixeira do ADR-008) e o botao "Excluir" da tela
-- faz soft delete (src/hooks/useApiKeys.ts deleteKey). Como este autenticador
-- filtrava apenas `active = true`, a chave "apagada" seguia valida na API publica.
-- Reproduzido integralmente de pg_get_functiondef em producao; a unica mudanca
-- e o filtro `deleted_at IS NULL`.
CREATE OR REPLACE FUNCTION public.authenticate_api_key(_key_hash text, _limit integer DEFAULT 600)
 RETURNS TABLE(key_id uuid, user_id uuid, scopes text[], prefix text, organization_id uuid, allowed boolean, current_count integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_key RECORD;
  v_window TIMESTAMPTZ := date_trunc('hour', now());
  v_org_count INTEGER;
BEGIN
  SELECT k.id, k.user_id, k.scopes, k.prefix, k.organization_id
    INTO v_key
    FROM public.api_keys k
   WHERE k.key_hash = _key_hash
     AND k.active = true
     AND k.deleted_at IS NULL
     AND (k.expires_at IS NULL OR k.expires_at > now())
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  UPDATE public.api_keys SET last_used_at = now() WHERE id = v_key.id;

  INSERT INTO public.api_rate_limits (api_key_id, window_start, count)
  VALUES (v_key.id, v_window, 1)
  ON CONFLICT (api_key_id, window_start)
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now();

  INSERT INTO public.api_org_rate_limits (organization_id, window_start, count)
  VALUES (v_key.organization_id, v_window, 1)
  ON CONFLICT ON CONSTRAINT api_org_rate_limits_window_key
  DO UPDATE SET count = public.api_org_rate_limits.count + 1, updated_at = now()
  RETURNING count INTO v_org_count;

  RETURN QUERY SELECT
    v_key.id,
    v_key.user_id,
    v_key.scopes,
    v_key.prefix,
    v_key.organization_id,
    (v_org_count <= _limit)::boolean,
    v_org_count,
    (v_window + interval '1 hour');
END;
$function$;

-- PUBLIC precisa estar na lista: toda funcao nasce com EXECUTE para PUBLIC, que
-- e' o que `anon` e `authenticated` herdam. Revogar so dos dois papeis deixa o
-- grant padrao valendo — 20261124180000 e 20261126120000 ja revogam de PUBLIC,
-- e um REVOKE sem PUBLIC aqui reabriria o que aquelas fecharam.
REVOKE EXECUTE ON FUNCTION public.authenticate_api_key(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authenticate_api_key(text, integer) TO service_role;

-- 2) Views sem `security_invoker` rodavam como o dono (postgres) e devolviam
-- agregados de lusha_contacts de TODAS as organizacoes, ignorando a RLS da tabela
-- (lc_select usa auth.uid()). O `security_invoker=true` de 20260722100434 foi
-- perdido quando 20261124070000 recriou as views com CREATE OR REPLACE sem a opcao.
ALTER VIEW public.v_lusha_cache_stats    SET (security_invoker = true);
ALTER VIEW public.v_lux_enrichment_health SET (security_invoker = true);

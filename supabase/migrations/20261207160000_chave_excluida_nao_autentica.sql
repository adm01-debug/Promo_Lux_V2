-- Item 7 da reverificacao: chave de API excluida continuava autenticando.
--
-- `deleteKey` (src/hooks/useApiKeys.ts) apaga de verdade, mas `deleted_at` existe
-- em api_keys (20261121083400_soft_delete_tabelas_negocio.sql) e a lixeira grava
-- nessa coluna. authenticate_api_key so olhava `active`, entao uma chave enviada
-- para a lixeira seguia valida para a public-api.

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

  -- Contador por chave: mantido apenas como historico/telemetria por chave.
  INSERT INTO public.api_rate_limits (api_key_id, window_start, count)
  VALUES (v_key.id, v_window, 1)
  ON CONFLICT (api_key_id, window_start)
  DO UPDATE SET count = public.api_rate_limits.count + 1, updated_at = now();

  -- Contador que decide liberacao: a conta inteira, somando todas as chaves.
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

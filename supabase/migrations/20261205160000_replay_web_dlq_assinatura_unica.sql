-- A funcao replay_web_dead_letter_batch existe em producao em DUAS versoes:
--
--   (_organization_id uuid, _limit integer)   -> so exige is_org_member, devolve integer
--   (p_organization_id, p_dlq_ids, p_limit,
--    p_actor, p_reason)                        -> exige has_org_role admin, devolve jsonb
--
-- A versao nova foi criada para exigir admin e gravar auditoria, mas a antiga
-- nunca foi removida. Com duas sobrecargas o PostgREST devolve PGRST203 em
-- qualquer chamada por nome, e a protecao nao vale: o front (useWebScrape)
-- chamava justamente a antiga, entao qualquer MEMBRO da organizacao
-- reprocessava a fila morta sem ser admin e sem deixar rastro em audit_logs.
--
-- Removida a antiga. A unica chamada que a usava foi migrada para p_limit em
-- src/hooks/useWebScrape.ts, e o formato de retorno (jsonb) foi ajustado.
--
-- `_organization_id`/`_limit` so existiam nessa assinatura, entao o DROP nao
-- alcanca outra funcao. DROP ... IF EXISTS para nao quebrar se o ambiente ja
-- estiver limpo.
DROP FUNCTION IF EXISTS public.replay_web_dead_letter_batch(uuid, integer);

-- Garante que so a versao endurecida fica exposta ao cliente.
REVOKE EXECUTE ON FUNCTION public.replay_web_dead_letter_batch(uuid, uuid[], integer, uuid, text)
  FROM anon;
GRANT EXECUTE ON FUNCTION public.replay_web_dead_letter_batch(uuid, uuid[], integer, uuid, text)
  TO authenticated, service_role;

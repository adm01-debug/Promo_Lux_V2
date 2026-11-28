-- Etapa 134 (G15-1): o registro de violacao de organizacao nunca era gravado.
--
-- src/lib/orgErrorHandler.ts:479-488 fazia INSERT direto em public.audit_logs
-- pelo navegador. audit_logs nao tem politica de INSERT para authenticated — e
-- nao deve ter, porque auditoria escrita pelo cliente e auditoria que o
-- cliente escolhe. O insert falhava com 42501, o erro era engolido em :489 e o
-- indice criado so para esse dado (20260711194801, WHERE table_name =
-- '__org_violation') nunca recebeu uma linha. Resultado: count_recent_org_
-- violations() e evaluate_org_violation_alerts() rodavam sempre sobre zero.
--
-- Solucao: funcao SECURITY DEFINER que grava a violacao com o ator vindo de
-- auth.uid() — nunca de parametro. Qualquer um poderia registrar violacao no
-- nome de outro usuario se o id viesse de fora.

CREATE OR REPLACE FUNCTION public.record_org_violation(
  _expected_org uuid,
  _payload jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'violacao de organizacao so pode ser registrada por usuario autenticado'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- O payload vem do cliente e e apenas informativo; o que identifica a
  -- tentativa e o ator (auth.uid()) e a organizacao esperada.
  INSERT INTO public.audit_logs (
    actor_id, table_name, record_id, action, old_data, new_data, organization_id
  ) VALUES (
    v_actor,
    '__org_violation',
    v_actor,
    'update',
    NULL,
    COALESCE(_payload, '{}'::jsonb),
    _expected_org
  );
END;
$$;

COMMENT ON FUNCTION public.record_org_violation(uuid, jsonb) IS
  'Etapa 134: grava violacao de escopo de organizacao com o ator tirado de auth.uid(). Substitui o INSERT direto do navegador em audit_logs, que a RLS sempre barrava.';

REVOKE EXECUTE ON FUNCTION public.record_org_violation(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_org_violation(uuid, jsonb) TO authenticated, service_role;
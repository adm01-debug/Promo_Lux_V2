-- A-114: desligar o gasto com CNPJa passa a valer para a organizacao inteira.
--
-- Causa: `src/hooks/useCnpjAutoEnrichSetting.ts` guardava a preferencia so no
-- `localStorage` do navegador de quem clicou, e ja comecava ligada. O colega ao
-- lado, o celular do mesmo usuario e qualquer navegador novo continuavam
-- consultando o provedor pago. Um interruptor de custo precisa ser chave da
-- organizacao, como `mfa_required` e `ip_allowlist_enabled` ja sao.
--
-- A coluna entra LIGADA (default true) para nao mudar o comportamento de quem
-- ja usa o produto: hoje o padrao de fato e "ligado" (o hook retornava true
-- quando nao havia nada gravado).
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cnpj_auto_enrich_enabled boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.organizations.cnpj_auto_enrich_enabled IS
  'A-114: organizacao consulta o CNPJa automaticamente ao digitar um CNPJ valido. Entra ligada; liga/desliga por set_org_cnpj_auto_enrich().';

-- Leitura: qualquer membro precisa saber se o formulario dele deve consultar o
-- provedor. Devolve tambem se quem perguntou pode mexer no interruptor, para a
-- tela nao oferecer um controle que o banco vai recusar.
CREATE OR REPLACE FUNCTION public.org_cnpj_auto_enrich(p_org_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _enabled boolean;
  _is_member boolean := false;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  _is_member := public.is_org_member(p_org_id, _uid);
  IF NOT _is_member THEN
    RAISE EXCEPTION 'sem acesso a esta organizacao' USING ERRCODE = '42501';
  END IF;

  SELECT o.cnpj_auto_enrich_enabled INTO _enabled
  FROM public.organizations o WHERE o.id = p_org_id;

  RETURN jsonb_build_object(
    'enabled', COALESCE(_enabled, true),
    'can_manage', public.has_org_role(p_org_id, _uid, 'admin'::public.app_role)
  );
END;
$function$;

-- Interruptor: so administrador da organizacao liga/desliga, porque a conta do
-- provedor e paga e o efeito vale para todo mundo da organizacao.
CREATE OR REPLACE FUNCTION public.set_org_cnpj_auto_enrich(p_org_id uuid, p_enabled boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(p_org_id, _uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da organizacao' USING ERRCODE = '42501';
  END IF;

  UPDATE public.organizations
     SET cnpj_auto_enrich_enabled = COALESCE(p_enabled, true),
         updated_at = now()
   WHERE id = p_org_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'organizacao inexistente' USING ERRCODE = 'P0002';
  END IF;

  RETURN jsonb_build_object('enabled', COALESCE(p_enabled, true), 'can_manage', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.org_cnpj_auto_enrich(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_org_cnpj_auto_enrich(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.org_cnpj_auto_enrich(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_org_cnpj_auto_enrich(uuid, boolean) TO authenticated, service_role;

-- Item 47 de docs/auditoria-planejado/08-reverificacao-2026-12-05.md
--
-- "Excluir conta" abre um pedido DSAR de `erasure` por organizacao e o motor
-- `fulfill_dsar_request` atende. Mas a trilha era so do administrador
-- (`list_dsar_requests` exige admin): o titular via "aguardando" e nao tinha
-- como saber em que pe cada organizacao estava, nem se o pedido travou.
--
-- Esta RPC devolve, para o proprio titular, o andamento dos pedidos que o
-- pedido de exclusao dele gerou. Nada de outra pessoa, nada de outro assunto:
-- filtra por user_id = auth.uid() e pelos ids gravados no proprio pedido.

CREATE OR REPLACE FUNCTION public.my_deletion_dsar_status()
RETURNS TABLE (
  request_id uuid,
  organization_name text,
  request_type text,
  status text,
  criado_em timestamptz,
  prazo_em timestamptz,
  atendido_em timestamptz,
  dias_restantes integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    d.id,
    COALESCE(o.name, 'Organizacao')::text AS organization_name,
    d.request_type::text,
    d.status::text,
    d.created_at,
    COALESCE(d.due_at, d.created_at + interval '30 days'),
    d.completed_at,
    GREATEST(
      ceil(extract(epoch FROM (COALESCE(d.due_at, d.created_at + interval '30 days') - now())) / 86400)::integer,
      0
    )
  FROM public.account_deletion_requests a
  CROSS JOIN LATERAL unnest(a.dsar_request_ids) AS pedido(dsar_id)
  JOIN public.data_subject_requests d ON d.id = pedido.dsar_id
  LEFT JOIN public.organizations o ON o.id = d.organization_id
  WHERE a.user_id = _uid
    AND a.status IN ('pending', 'completed')
  ORDER BY d.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.my_deletion_dsar_status() FROM public;
REVOKE ALL ON FUNCTION public.my_deletion_dsar_status() FROM anon;
GRANT EXECUTE ON FUNCTION public.my_deletion_dsar_status() TO authenticated;

COMMENT ON FUNCTION public.my_deletion_dsar_status() IS
  'Item 47 (reverificacao 2026-12-05): o titular acompanha os pedidos DSAR gerados pela propria exclusao de conta.';

-- health_checks esta com RLS ligada e nenhuma policy: so o service_role escreve (edge
-- `health`) e ninguem le. O rodape do sistema mostrava "Online" apenas por existir
-- workflow ativo — nao checava banco, APIs de extracao nem gateway de IA.
--
-- Esta funcao e a leitura segura do ultimo retrato coletado pela edge. Devolve a linha
-- mais recente e a idade em minutos; SECURITY DEFINER com checagem de autorizacao
-- (service_role ou qualquer usuario autenticado de organizacao existente), sem expor
-- metadata por organizacao — o dado e global do sistema.
CREATE OR REPLACE FUNCTION public.sistema_saude_atual()
RETURNS TABLE (
  status text,
  last_check timestamptz,
  idade_minutos integer,
  checks_atrasados text[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.health_checks;
BEGIN
  IF auth.role() <> 'service_role' THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE user_id = auth.uid() AND deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT * INTO v_row
  FROM public.health_checks
  WHERE service_name = 'lux-ia-system'
  ORDER BY last_check DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Checagens degradadas ou fora do prazo (a edge roda a cada 5 min; 30 min e o limite).
  RETURN QUERY
  SELECT
    v_row.status,
    v_row.last_check,
    (EXTRACT(EPOCH FROM (now() - v_row.last_check)) / 60)::integer,
    COALESCE(
      ARRAY(
        SELECT c.key
        FROM jsonb_each(COALESCE(v_row.metadata, '{}'::jsonb)) AS c(key, value)
        WHERE c.value->>'status' IS DISTINCT FROM 'healthy'
        ORDER BY c.key
      ),
      '{}'::text[]
    );
END;
$$;

REVOKE ALL ON FUNCTION public.sistema_saude_atual() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sistema_saude_atual() TO authenticated, service_role;

-- =============================================================================
-- A-159: o ultimo IP de cada pessoa deixa de ser visivel para qualquer colega
-- =============================================================================
-- `organization_members.last_known_ip` e `organizations.last_known_ip` guardam
-- IP, que e dado pessoal (LGPD art. 5, I). As policies de leitura das duas
-- tabelas sao por organizacao ("Members can view co-members"), entao qualquer
-- membro -- inclusive so-leitura -- podia ler a coluna e ver de onde os colegas
-- acessam. Nenhuma tela lia essa coluna: as duas leituras do produto passam por
-- funcao SECURITY DEFINER (`get_my_ip_status`, `current_request_ip`), que nao
-- depende de grant do papel que chamou.
--
-- No Postgres nao da para "revogar uma coluna" de quem tem SELECT na tabela
-- inteira: o REVOKE por coluna e ignorado nesse caso. A unica forma e tirar o
-- SELECT da tabela e devolve-lo coluna a coluna, menos a coluna sensivel -- e e
-- isso que o bloco abaixo faz, montando a lista a partir do catalogo para nao
-- esquecer coluna nenhuma no momento em que roda.
--
-- Consequencia aceita e documentada: coluna NOVA nestas duas tabelas nasce sem
-- SELECT para `authenticated` ate que a migration que a cria faca o GRANT. Isso
-- aparece na hora (a consulta erra com "permission denied for column"), ao
-- contrario do vazamento silencioso que havia aqui.
--
-- Para o admin, que precisa do dado para montar a lista de IPs permitidos, o
-- acesso volta por RPC com portao explicito (`org_member_last_ips`).
DO $$
DECLARE
  _tabela text;
  _colunas text;
BEGIN
  FOREACH _tabela IN ARRAY ARRAY['organization_members', 'organizations'] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = _tabela
         AND column_name = 'last_known_ip'
    ) THEN
      RAISE NOTICE 'public.% sem last_known_ip: nada a restringir', _tabela;
      CONTINUE;
    END IF;

    SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
      INTO _colunas
      FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = _tabela
       AND column_name <> 'last_known_ip';

    EXECUTE format('REVOKE SELECT ON public.%I FROM authenticated', _tabela);
    EXECUTE format('GRANT SELECT (%s) ON public.%I TO authenticated', _colunas, _tabela);
  END LOOP;
END;
$$;

COMMENT ON COLUMN public.organization_members.last_known_ip IS
  'Ultimo IP visto para este vinculo. Dado pessoal: `authenticated` nao tem '
  'SELECT nesta coluna (A-159). Leitura pelo proprio usuario via '
  '`get_my_ip_status`; pelo admin via `org_member_last_ips`.';

COMMENT ON COLUMN public.organizations.last_known_ip IS
  'Ultimo IP visto na organizacao (compatibilidade). Dado pessoal: '
  '`authenticated` nao tem SELECT nesta coluna (A-159).';

-- Admin da organizacao ve o ultimo IP de cada membro, com o nome ao lado, para
-- decidir quais faixas entram na lista de IPs permitidos. Quem nao e admin
-- recebe zero linhas -- nao um erro -- para a tela simplesmente nao mostrar o
-- bloco.
CREATE OR REPLACE FUNCTION public.org_member_last_ips(_org_id uuid)
RETURNS TABLE (
  user_id uuid,
  nome text,
  papel text,
  last_known_ip text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF _org_id IS NULL OR auth.uid() IS NULL THEN
    RETURN;
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::app_role) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT m.user_id,
         COALESCE(p.full_name, '') AS nome,
         m.role::text AS papel,
         m.last_known_ip
    FROM public.organization_members m
    LEFT JOIN public.profiles p ON p.id = m.user_id
   WHERE m.organization_id = _org_id
     AND m.deleted_at IS NULL
     AND m.last_known_ip IS NOT NULL
   ORDER BY COALESCE(p.full_name, ''), m.user_id;
END;
$$;

COMMENT ON FUNCTION public.org_member_last_ips(uuid) IS
  'A-159: ultimo IP por membro, so para admin da organizacao. Sem papel de '
  'admin retorna zero linhas.';

REVOKE ALL ON FUNCTION public.org_member_last_ips(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.org_member_last_ips(uuid) TO authenticated, service_role;

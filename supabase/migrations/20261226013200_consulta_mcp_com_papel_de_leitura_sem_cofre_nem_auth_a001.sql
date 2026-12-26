-- =============================================================================
-- A-001 (E007) — a consulta MCP passa a rodar com um papel que so' le `public`
-- =============================================================================
-- `run_readonly_query` e' SECURITY DEFINER e o dono era `postgres`, que no banco
-- vivo e' membro de `pg_read_all_data`. A unica barreira contra cofre e auth era
-- uma lista de palavras, e ela nao segura. Medido no Postgres descartavel, todos
-- passavam:
--   * `"auth"."users"` e `"vault".secrets` (nome entre aspas);
--   * `auth/**/.users` (comentario no meio);
--   * `query_to_xml('select secret from vault.secrets', ...)` — a consulta vai
--     dentro de um texto, e o portao apaga textos antes de olhar.
-- O cofre de producao guarda a chave `service_role`.
--
-- Agora o dono da funcao e' `mcp_leitor`, sem login e sem ser membro de nenhum
-- outro papel: SELECT em `public` e o que o PostgreSQL da' a qualquer um
-- (`pg_catalog`, `information_schema`). Dentro de funcao SECURITY DEFINER o
-- PostgreSQL recusa trocar de papel, entao a consulta nao tem como voltar.
-- `BYPASSRLS` porque o diagnostico da plataforma enxerga todas as organizacoes,
-- como antes. A lista de palavras continua na funcao como segunda camada.
--
-- Muda para quem consulta: funcoes de `public` (execute so' de service_role),
-- `cron.job_run_details` e o texto das consultas de outras sessoes deixam de
-- estar ao alcance. Nada passa a estar.
--
-- A rota (`mcp-query`, admin de plataforma com service_role) nao muda: mesma
-- assinatura e mesmos privilegios de execucao.
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mcp_leitor') THEN
    CREATE ROLE mcp_leitor NOLOGIN BYPASSRLS;
  END IF;
END;
$$;

-- Sem ser membro, quem aplica a migration nao consegue entregar a funcao ao
-- papel nem redefini-la depois.
GRANT mcp_leitor TO CURRENT_USER;

GRANT USAGE ON SCHEMA public TO mcp_leitor;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO mcp_leitor;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO mcp_leitor;

-- O novo dono precisa de CREATE no esquema so' no instante da troca.
GRANT CREATE ON SCHEMA public TO mcp_leitor;
ALTER FUNCTION public.run_readonly_query(text, integer) OWNER TO mcp_leitor;
REVOKE CREATE ON SCHEMA public FROM mcp_leitor;

COMMENT ON FUNCTION public.run_readonly_query(text, integer) IS
  'Consulta somente leitura para diagnostico, chamada so pela edge mcp-query com service_role. Roda como mcp_leitor, que so le public e catalogos: sem vault nem auth (A-001).';

-- N-V1/N-V2 da reverificacao de 2026-12-05
-- (docs/auditoria-planejado/08-reverificacao-2026-12-05.md, §3).
--
-- `v_extensions_audit` e `v_sec_definer_anon_grants` sao views de diagnostico de
-- infraestrutura: leem apenas o catalogo do Postgres (pg_extension, pg_proc,
-- pg_auth_members) e servem para a auditoria de extensoes e para o guard
-- scripts/check-anon-grants-view.sh. Nao tem um unico dado de cliente.
--
-- O que estava errado: as duas rodam como o dono (security_invoker=false) e
-- tinham SELECT para `authenticated`, entao qualquer usuario logado - inclusive
-- de outra organizacao - enxergava a superficie de ataque do banco: quais
-- funcoes SECURITY DEFINER existem e quais sao executaveis por `anon`.
--
-- Por que nao `security_invoker = true`, que resolveria o padrao: os catalogos
-- do sistema (pg_proc, pg_extension, pg_auth_members, pg_class) tem RLS
-- desligado, entao o invoker nao filtra nada e a view continuaria devolvendo
-- exatamente as mesmas linhas - so perderia o "roda como o dono" sem ganho.
-- Alem disso, `authenticated` nao tem SELECT direto em pg_proc, e os scripts
-- que leem essas views passariam a quebrar com "permission denied".
--
-- A correcao e tirar o grant de quem nao precisa. Quem continua lendo:
--   postgres e service_role (guard de CI, scripts de auditoria).
-- Se `authenticated` alguma vez precisar ver o resultado, o caminho e uma RPC
-- SECURITY DEFINER com checagem de admin, nao a view crua.

REVOKE ALL ON public.v_extensions_audit     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.v_sec_definer_anon_grants FROM PUBLIC, anon, authenticated;

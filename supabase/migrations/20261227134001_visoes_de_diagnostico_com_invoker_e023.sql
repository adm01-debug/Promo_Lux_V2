-- E023 / A-028: as duas visoes de diagnostico passam a rodar com o privilegio de
-- quem consulta, e a terceira visao de meta declara por que roda como dono.
--
-- v_extensions_audit e v_sec_definer_anon_grants leem so catalogo do Postgres
-- (pg_extension, pg_namespace, pg_proc, pg_auth_members, pg_roles), que todo
-- papel ja le. Quem consulta (ci_guards_ro no guard
-- scripts/check-anon-grants-view.sh, service_role, postgres) recebe as mesmas
-- linhas. Os grants nao mudam: anon e authenticated continuam sem SELECT
-- (20261205153000).
--
-- org_leaderboard, sales_goal_progress e sales_goals_detailed CONTINUAM rodando
-- como dono: precisam de profiles para o nome dos colegas e ja filtram por
-- is_org_member. So o comentario da terceira muda, para a excecao ficar
-- declarada no banco. O verificador (scripts/supabase_snapshot/snapshot.py) tem
-- a lista fechada das tres; nao decide pelo comentario.
--
-- Volta atras:
--   ALTER VIEW public.v_extensions_audit RESET (security_invoker);
--   ALTER VIEW public.v_sec_definer_anon_grants RESET (security_invoker);
--   COMMENT ON VIEW public.sales_goals_detailed IS 'Meta de vendas com o realizado ja calculado: alvo, atingido, percentual e o nome do responsavel.';

ALTER VIEW IF EXISTS public.v_extensions_audit SET (security_invoker = true);
ALTER VIEW IF EXISTS public.v_sec_definer_anon_grants SET (security_invoker = true);

COMMENT ON VIEW public.sales_goals_detailed IS
  'Meta de vendas com o realizado ja calculado: alvo, atingido, percentual e o nome do responsavel. Executa como dono (precisa de profiles para o nome); as linhas saem de sales_goal_progress, que filtra pela organizacao de quem consulta, via is_org_member.';

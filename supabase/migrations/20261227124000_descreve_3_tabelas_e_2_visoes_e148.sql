-- =============================================================================
-- E148 (A-170): 3 tabelas sem descricao e 2 visoes com o texto corrompido
-- =============================================================================
-- Retrato do banco de producao (origin/contexto, 2026-12-27):
--   * circuit_breaker_snapshots, email_sync_log e org_violation_alerts aparecem
--     sem COMMENT ON TABLE;
--   * o comentario de v_extensions_audit e de v_sec_definer_anon_grants tem
--     U+FFFD no lugar das letras acentuadas.
-- So COMMENT: nenhuma estrutura, definicao de visao, grant ou dado muda.
-- O arquivo precisa ser gravado e aplicado em UTF-8.
--
-- Volta: COMMENT ON TABLE ... IS NULL nas 3 tabelas (estado anterior em
-- producao). Nas 2 visoes o texto anterior era o corrompido; nada a restaurar.
-- =============================================================================

COMMENT ON TABLE public.circuit_breaker_snapshots IS
  'Histórico do estado dos disjuntores por serviço externo: fechado, aberto ou meio aberto, quantidade de falhas e limite. Gravado por rotina do servidor e lido no monitoramento pelo administrador da plataforma.';

COMMENT ON TABLE public.email_sync_log IS
  'Histórico das tentativas de sincronização de cada conta de e-mail: resultado, mensagens varridas e gravadas, nova tentativa, necessidade de reconectar, erro e duração.';

COMMENT ON TABLE public.org_violation_alerts IS
  'Alertas de organização que passou do limite de violações de isolamento (OrgMismatchError) numa janela de tempo: quantidade, tabelas mais atingidas e resultado do envio pelo webhook security.org_violation_threshold.';

COMMENT ON VIEW public.v_extensions_audit IS
  'Auditoria de extensões PostgreSQL. Identifica candidatas à migração para o schema extensions. Consultar antes de executar migração de extensões. ADR-009.';

COMMENT ON VIEW public.v_sec_definer_anon_grants IS
  'Detecta funções SECURITY DEFINER com grant EXECUTE para anon. O conjunto esperado está em scripts/sql/security-definer-allowlist.txt e o CI (scripts/check-anon-grants-view.sh) falha se divergir. ADR-009.';

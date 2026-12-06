-- N-M (mapa 08-reverificacao-2026-12-05): a unica coluna de estado do banco
-- com texto livre.
--
-- O mapa dizia "status sem CHECK" sem enumerar. Medido em producao: de 20
-- colunas `status`/`state` textuais, 19 ja tem CHECK; so
-- `circuit_breaker_alert_history.state` ficou de fora. As demais
-- (`account_deletion_requests`, `campaign_recipients`, `workflow_runs`, ...)
-- conferidas uma a uma.
--
-- O valor nao e livre: `evaluate_circuit_breaker_alerts` copia essa coluna de
-- `circuit_breakers.state`, que ja tem CHECK com exatamente estes tres valores
-- (circuit_breakers_state_check). Sem CHECK aqui, um erro de digitacao no
-- historico passa e quebra a contagem por estado do painel.
--
-- Antes de aplicar a restricao, confere os dados existentes: se houver algum
-- valor fora da lista, a migration falha em vez de adivinhar a correcao.

DO $$
DECLARE
  fora text;
BEGIN
  SELECT string_agg(DISTINCT state, ', ') INTO fora
    FROM public.circuit_breaker_alert_history
   WHERE state IS NOT NULL
     AND state NOT IN ('closed', 'open', 'half-open');

  IF fora IS NOT NULL THEN
    RAISE EXCEPTION
      'circuit_breaker_alert_history.state tem valor fora do dominio: %', fora;
  END IF;
END $$;

ALTER TABLE public.circuit_breaker_alert_history
  DROP CONSTRAINT IF EXISTS circuit_breaker_alert_history_state_check;

ALTER TABLE public.circuit_breaker_alert_history
  ADD CONSTRAINT circuit_breaker_alert_history_state_check
  CHECK (state IS NULL OR state = ANY (ARRAY['closed'::text, 'open'::text, 'half-open'::text]));

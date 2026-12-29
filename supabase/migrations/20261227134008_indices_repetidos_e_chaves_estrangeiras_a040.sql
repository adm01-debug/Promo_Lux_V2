-- E144 / A-040: retira 4 indices repetidos e indexa as chaves estrangeiras sem indice.
--
-- Cada indice retirado tem um indice UNICO nas mesmas colunas, que continua:
--   idx_auth_rate_limits_identifier  -> uq_auth_rate_limits_identifier
--   idx_satisfaction_responses_token -> satisfaction_responses_token_key
--   idx_api_rate_limits_window       -> api_rate_limits_api_key_id_window_start_key
--   places_api_usage_org_month_idx   -> places_api_usage_organization_id_month_key
-- Os dois ultimos tinham a segunda coluna em DESC; o unico (ASC) atende a mesma
-- consulta lido de tras para frente.

DROP INDEX IF EXISTS public.idx_auth_rate_limits_identifier;
DROP INDEX IF EXISTS public.idx_satisfaction_responses_token;
DROP INDEX IF EXISTS public.idx_api_rate_limits_window;
DROP INDEX IF EXISTS public.places_api_usage_org_month_idx;

-- As 11 apontadas pelo lint fk_without_index no retrato de producao.
CREATE INDEX IF NOT EXISTS idx_campaign_meetings_campaign_id
  ON public.campaign_meetings (campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_meetings_deal_id
  ON public.campaign_meetings (deal_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_created_by
  ON public.consent_records (created_by);
CREATE INDEX IF NOT EXISTS idx_consent_records_stakeholder_id
  ON public.consent_records (stakeholder_id);
CREATE INDEX IF NOT EXISTS idx_deal_tasks_assigned_to
  ON public.deal_tasks (assigned_to);
CREATE INDEX IF NOT EXISTS idx_feature_flags_organization_id
  ON public.feature_flags (organization_id);
CREATE INDEX IF NOT EXISTS idx_message_channels_created_by
  ON public.message_channels (created_by);
CREATE INDEX IF NOT EXISTS idx_message_logs_channel_id
  ON public.message_logs (channel_id);
CREATE INDEX IF NOT EXISTS idx_message_logs_user_id
  ON public.message_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_oauth_state_nonces_organization_id
  ON public.oauth_state_nonces (organization_id);
CREATE INDEX IF NOT EXISTS idx_organizations_plan_id
  ON public.organizations (plan_id);

-- Este ja existe em producao, mas nenhuma migration o criava: em producao nao
-- faz nada; num banco montado do zero, cria o que faltava.
CREATE INDEX IF NOT EXISTS idx_qa_ingest_tokens_created_by
  ON public.qa_ingest_tokens (created_by);

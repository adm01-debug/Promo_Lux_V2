-- Liga a extração estruturada por IA da raspagem web (edge web-scrape-extract).
-- Decisão do dono em 2026-12-14 (custo de IA aprovado). A flag nasceu desligada em
-- 20260721223228_9f320c24-b3f3-4067-9e70-b9924824f7c9.sql:315. A edge confere a flag
-- antes de chamar a IA e limita a 120 extrações por hora por usuário.
-- Mesmo padrão de set_places_api_new_flag: unique em flag_key
-- (20260513143000_feature_flags_reconcile_para_flag_key.sql).
-- Para desligar: a mesma instrução com is_enabled = false.

INSERT INTO public.feature_flags (flag_key, is_enabled)
VALUES ('web_scrape_extract_enabled', true)
ON CONFLICT (flag_key) DO UPDATE
  SET is_enabled = true,
      updated_at = now();

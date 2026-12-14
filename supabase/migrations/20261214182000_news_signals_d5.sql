-- Gap D5: sinais de intenção automáticos a partir de notícias.
--
-- Antes: `intent_signals.type` só aceitava cinco valores e a única coleta
-- automática era `tech_adoption` (technographics-detect). `hiring` e `funding`
-- existiam no vocabulário, mas só entravam digitados à mão em
-- `IntentSignalsView`; "layoffs" e "exec changes" nem tinham tipo.
--
-- Agora a edge `news-signals-collect` lê o RSS público do Google News por
-- empresa, classifica o texto em `news | hiring | funding | layoffs |
-- exec_change` e grava o sinal com o link da matéria em `metadata.url`.
--
-- Esta migration faz três coisas:
--   1. amplia o CHECK de `type` para o vocabulário novo;
--   2. cria `companies.last_news_collect_at`, usada como fila (coleta a
--      empresa que foi coletada há mais tempo);
--   3. agenda a coleta diária por pg_cron.

-- 1. Vocabulário de tipos -----------------------------------------------------
ALTER TABLE public.intent_signals
  DROP CONSTRAINT IF EXISTS intent_signals_type_check;

ALTER TABLE public.intent_signals
  ADD CONSTRAINT intent_signals_type_check
  CHECK (type = ANY (ARRAY[
    'website_visit'::text,
    'hiring'::text,
    'funding'::text,
    'tech_adoption'::text,
    'content_engagement'::text,
    'news'::text,
    'layoffs'::text,
    'exec_change'::text
  ]));

-- 2. Controle da fila de coleta ----------------------------------------------
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS last_news_collect_at timestamp with time zone;

COMMENT ON COLUMN public.companies.last_news_collect_at IS
  'Última coleta automática de sinais de notícia (edge news-signals-collect). Usada como fila: a coleta pega as empresas com data mais antiga.';

-- O cron ordena por esta coluna com NULLS FIRST: empresa nunca coletada vem
-- antes. Sem o índice, cada rodada varre a tabela inteira de empresas.
CREATE INDEX IF NOT EXISTS idx_companies_last_news_collect
  ON public.companies (last_news_collect_at NULLS FIRST)
  WHERE deleted_at IS NULL;

-- 3. Coleta diária ------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'news-signals-collect-daily') THEN
      PERFORM cron.unschedule('news-signals-collect-daily');
    END IF;
    PERFORM cron.schedule(
      'news-signals-collect-daily',
      '20 6 * * *',
      $job$
        SELECT net.http_post(
          url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/news-signals-collect',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
          ),
          body := jsonb_build_object('trigger', 'cron', 'at', now(), 'limite', 5)
        );
      $job$
    );
  END IF;
END $$;
-- N-K (mapsa 08-reverificacao-2026-12-05): crons duplicados da Rodada #18.
--
-- Quando a Rodada #18 foi substituida, os jobs novos foram agendados e os
-- antigos ficaram para tras. Medido em producao antes desta migration:
--
--   job 15  campaign-dispatch-10min          */10  -> /campaign-dispatch
--   job 31  campaign-dispatch-every-10min    */10  -> /campaign-dispatch
--         (mesma URL, mesmos headers; o body muda so o nome do campo -
--          e o campaign-dispatch nao le o body, so faz req.json().catch)
--
--   job 18  dlq-alerts-15min                 */15  -> /dlq-alerts
--   job 32  round18-dlq-alerts-15m           */15  -> /dlq-alerts
--         (mesma URL, mesmos headers)
--
--   job 109 capture-dlq-health-hourly        @hourly  -> capture_dlq_health_snapshots()
--   job 110 round18-capture-dlq-snapshots-10m */10   -> capture_dlq_health_snapshots()
--         (a MESMA funcao SQL, sem argumento: 110 roda 6x mais rapido que 109
--          sobre o mesmo alvo)
--
-- Efeito hoje: a campanha dispara duas vezes no mesmo minuto - dobro de
-- chamadas a API do provedor de e-mail - e o snapshot de DLQ grava um ponto
-- extra a cada hora, poluindo a serie que o alerta usa como referencia.
--
-- Remove o lado legado de cada par, preservando o que tem nome limpo e/ou
-- maior frequencia. So remove se o irmao existir: se alguem renomeou, nada
-- aqui apaga o ultimo cron de um alvo.

DO $$
DECLARE
  par record;
  restantes integer;
BEGIN
  FOR par IN
    SELECT * FROM (VALUES
      -- job a remover        -- job que fica (guarda)
      (31,  'campaign-dispatch-10min'),
      (32,  'dlq-alerts-15min'),
      (109, 'round18-capture-dlq-snapshots-10m')
    ) AS t(remover, guarda)
  LOOP
    CONTINUE WHEN NOT EXISTS (SELECT 1 FROM cron.job WHERE jobid = par.remover);
    CONTINUE WHEN NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = par.guarda);

    PERFORM cron.unschedule(par.remover);
    RAISE NOTICE 'cron duplicado removido: jobid=% (mantido: %)', par.remover, par.guarda;
  END LOOP;

  SELECT count(*) INTO restantes
    FROM cron.job
   WHERE jobname IN (
     'capture-dlq-health-hourly',
     'round18-capture-dlq-snapshots-10m'
   );
  IF restantes = 0 THEN
    RAISE WARNING 'capture_dlq_health_snapshots ficou sem cron; reativar';
  END IF;
END $$;

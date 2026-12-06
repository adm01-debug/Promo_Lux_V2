-- Snapshot de saude da DLQ gravando 7x o que devia.
--
-- A migracao 20261206234500 assumia que os jobs 109 e 110 eram o mesmo alvo e
-- removia o legado pela lista (31, 32, 109). Medido em producao em 2026-12-07:
--
--   job 109  capture-dlq-health-hourly         0 * * * *   capture_dlq_health_snapshots()
--   job 110  round18-capture-dlq-snapshots-10m */10 * * * *  capture_dlq_health_snapshots()
--
-- O jobid 109 e' justamente o que deve FICAR (nome limpo, horario redondo), e a
-- lista remove os ids 31, 32 e 109. Dos tres, so' o 32 sobreviveu com o nome
-- esperado (round18-dlq-alerts-15m, desativado); 31 e 109 foram renomeados para
-- os nomes limpos. Logo o "CONTINUE WHEN NOT EXISTS (... jobname = guarda)"
-- barrava a remocao e os dois crons de snapshot seguiram ativos.
--
-- Medido: 1847 execucoes bem-sucedidas do 110 e 308 do 109, sem erro; a tabela
-- dlq_health_snapshots esta' vazia apenas porque scrape_dead_letter esta' vazia
-- (a funcao grava 1 linha por organizacao por execucao). No primeiro item que
-- cair na DLQ, passariam a ser 7 linhas por hora sobre o mesmo alvo - e a serie
-- que o alerta usa como referencia fica 6x densa no mesmo intervalo.
--
-- Regra: fica o job de hora em hora (109). Remove o de 10 em 10 minutos (110)
-- pelo nome, e so' se o de hora existir - se alguem renomeou, nada aqui apaga o
-- ultimo cron de um alvo.

DO $$
DECLARE
  guarda integer;
BEGIN
  SELECT jobid INTO guarda
    FROM cron.job
   WHERE jobname = 'capture-dlq-health-hourly';

  IF guarda IS NULL THEN
    RAISE NOTICE 'snapshot por hora ausente: nada removido (reagende capture-dlq-health-hourly)';
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'round18-capture-dlq-snapshots-10m') THEN
    PERFORM cron.unschedule('round18-capture-dlq-snapshots-10m');
    RAISE NOTICE 'snapshot duplicado removido (mantido jobid=%)', guarda;
  END IF;
END $$;

-- Garante um unico cron para a funcao, mesmo que o nome tenha variado.
DO $$
DECLARE
  alvos text[];
BEGIN
  SELECT array_agg(jobname ORDER BY jobname) INTO alvos
    FROM cron.job
   WHERE command ILIKE '%capture_dlq_health_snapshots%'
     AND jobname <> 'capture-dlq-health-hourly';

  IF alvos IS NOT NULL THEN
    RAISE WARNING 'outros crons chamam capture_dlq_health_snapshots: %', alvos;
  END IF;
END $$;
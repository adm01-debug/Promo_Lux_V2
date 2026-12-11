-- C6 de docs/auditoria-planejado/02-gaps-enterprise.md: "Enviar no melhor
-- horario" estava AUSENTE. O disparo saia quando o next_action_at vencia,
-- qualquer hora do dia, inclusive de madrugada — o que derruba a taxa de
-- abertura (e-mail de prospeccao as 3h da manha do destinatario).
--
-- Aqui a janela e' configuracao da campanha, por dia da semana e por hora
-- LOCAL do destinatario (companies.timezone). Nada de modelo estatistico: a
-- regra e' explicita, o operador ve exatamente o que vai acontecer.

ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS send_window_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS send_window_start smallint NOT NULL DEFAULT 8,
  ADD COLUMN IF NOT EXISTS send_window_end smallint NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS send_window_days smallint[] NOT NULL DEFAULT '{1,2,3,4,5}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaigns'::regclass
       AND conname = 'campaigns_send_window_horas_check'
  ) THEN
    ALTER TABLE public.campaigns
      ADD CONSTRAINT campaigns_send_window_horas_check
      CHECK (send_window_start >= 0 AND send_window_end <= 24 AND send_window_start < send_window_end);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.campaigns'::regclass
       AND conname = 'campaigns_send_window_dias_check'
  ) THEN
    ALTER TABLE public.campaigns
      ADD CONSTRAINT campaigns_send_window_dias_check
      CHECK (send_window_days <@ ARRAY[1,2,3,4,5,6,7]::smallint[]);
  END IF;
END $$;

COMMENT ON COLUMN public.campaigns.send_window_enabled IS
  'Quando true, o disparo so acontece dentro da janela local do destinatario (C6).';
COMMENT ON COLUMN public.campaigns.send_window_start IS
  'Hora local (0-23) em que a janela abre.';
COMMENT ON COLUMN public.campaigns.send_window_end IS
  'Hora local (1-24) em que a janela fecha (exclusiva).';
COMMENT ON COLUMN public.campaigns.send_window_days IS
  'Dias da semana permitidos, ISO: 1=segunda ... 7=domingo.';

-- Coluna nova em tabela de negocio: o filtro por fuso precisa dela no caminho
-- quente do disparo (uma leitura por lote de empresas).
CREATE INDEX IF NOT EXISTS idx_companies_timezone
  ON public.companies (organization_id, id)
  WHERE deleted_at IS NULL;

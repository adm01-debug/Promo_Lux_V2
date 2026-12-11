-- I4 (auditoria-planejado/02-gaps-enterprise.md): e-mail personalizado por
-- destinatario. O `campaign-dispatch` sempre montou o corpo a partir do passo
-- da sequencia da campanha (com variaveis {{nome}}/{{empresa}}...), entao dois
-- prospects do mesmo segmento recebiam o texto identico. O `email-writer-bulk`
-- grava aqui a versao escrita para cada destinatario, e o disparo passa a
-- preferir esse texto. Sem as colunas, nada muda: o disparo cai no passo da
-- sequencia, como antes.

ALTER TABLE public.campaign_recipients
  ADD COLUMN IF NOT EXISTS personalized_subject text,
  ADD COLUMN IF NOT EXISTS personalized_body text,
  ADD COLUMN IF NOT EXISTS personalized_step integer,
  ADD COLUMN IF NOT EXISTS personalized_at timestamptz,
  ADD COLUMN IF NOT EXISTS personalized_by uuid;

COMMENT ON COLUMN public.campaign_recipients.personalized_subject IS
  'Assunto escrito para este destinatario (email-writer-bulk). Nulo = usa o assunto do passo da sequencia.';
COMMENT ON COLUMN public.campaign_recipients.personalized_body IS
  'Corpo escrito para este destinatario (email-writer-bulk). Nulo = usa o corpo do passo da sequencia.';
COMMENT ON COLUMN public.campaign_recipients.personalized_step IS
  'Indice do passo da sequencia a que o texto personalizado se aplica.';

-- O disparo le a fila por (campanha, proxima acao); o writer filtra por
-- passo personalizado para nao reescrever quem ja tem texto.
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_personalized_pendente
  ON public.campaign_recipients (campaign_id, personalized_step)
  WHERE personalized_body IS NULL;
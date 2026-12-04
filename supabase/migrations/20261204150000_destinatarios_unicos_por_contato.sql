-- Destinatarios de campanha: unicidade por CONTATO, nao por e-mail, e idempotencia.
--
-- Contexto: a tabela campaign_recipients nunca foi alimentada por nenhum
-- caminho do produto (so o motor de envio a lia). Ao ligar a montagem a partir
-- da agenda de contatos (edge campaign-enqueue-recipients), a forma que o
-- reenvio idempotente tem de nao duplicar precisa existir no banco:
--   * idx_campaign_recipients_unique (campaign_id, email) tratava o mesmo
--     e-mail em dois contatos como o mesmo destinatario — o segundo vinha com
--     stakeholder_id diferente e o unico estourava, derrubando o lote inteiro;
--   * nao havia unico (campaign_id, stakeholder_id), entao reenviar a montagem
--     criava linhas repetidas e o prospect recebia tudo duas vezes.
-- Passa a valer (campaign_id, stakeholder_id). O indice por e-mail continua
-- como indice comum (busca de supressao/descadastro segue rapida) — a
-- deduplicacao por e-mail acontece na montagem, que escolhe um contato por
-- endereco (supabase/functions/_shared/lista-destinatarios.ts).
DROP INDEX IF EXISTS public.idx_campaign_recipients_unique;

CREATE INDEX IF NOT EXISTS idx_campaign_recipients_email
  ON public.campaign_recipients (campaign_id, email);

CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_recipients_campaign_stakeholder
  ON public.campaign_recipients (campaign_id, stakeholder_id)
  WHERE stakeholder_id IS NOT NULL;

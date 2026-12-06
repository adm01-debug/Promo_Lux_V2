-- O estagio do negocio vive no Bitrix (SPA 1328, categoria 284) e a equipe
-- mexe nele de la. Sem guardar o id do estagio aqui, o app nao tem como
-- mostrar em que ponto do funil o contato esta — e o `bitrix-pull` nao teria
-- onde gravar o que leu.
--
-- Guardamos o id cru (`DT1328_284:UC_...`) e nao um enum proprio de
-- `status`: inventar um enum criaria uma segunda verdade sobre o funil, e
-- qualquer estagio novo no CRM viraria valor invalido aqui.
ALTER TABLE public.lusha_contacts
  ADD COLUMN IF NOT EXISTS bitrix_stage_id text;

COMMENT ON COLUMN public.lusha_contacts.bitrix_stage_id IS
  'Estagio do card no SPA do Bitrix (DT1328_284:*), sincronizado pelo bitrix-pull. Fonte da verdade e o Bitrix.';

-- Ultima vez que o `bitrix-pull` conferiu este contato. Sem isso o pull nao
-- consegue ser incremental e reler toda a carteira a cada execucao.
ALTER TABLE public.lusha_contacts
  ADD COLUMN IF NOT EXISTS bitrix_synced_at timestamptz;

COMMENT ON COLUMN public.lusha_contacts.bitrix_synced_at IS
  'Ultima leitura do contato/card no Bitrix pelo bitrix-pull.';

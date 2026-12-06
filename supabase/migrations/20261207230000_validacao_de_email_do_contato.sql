-- PoC A de docs/pesquisa-oss-linkedin-enrichment.md secao 9.
--
-- A funcao email-verify ja fazia a checagem completa (formato, MX, descartavel,
-- conta de papel, sondagem SMTP), mas so devolvia na tela: o veredito morria com
-- a sessao e a proxima campanha voltava a mandar para caixa que o servidor ja
-- tinha recusado. Estas colunas guardam o veredito no contato.

ALTER TABLE public.lusha_contacts
  ADD COLUMN IF NOT EXISTS email_validation_status text,
  ADD COLUMN IF NOT EXISTS email_validated_at timestamptz;

-- Restricao so vale quando ha valor: os 12 contatos existentes ficam nulos ate
-- alguem verificar, e nulo significa "nunca verificado", nao "invalido".
ALTER TABLE public.lusha_contacts
  DROP CONSTRAINT IF EXISTS lusha_contacts_email_validation_status_chk;
ALTER TABLE public.lusha_contacts
  ADD CONSTRAINT lusha_contacts_email_validation_status_chk
  CHECK (
    email_validation_status IS NULL
    OR email_validation_status = ANY (ARRAY['valido'::text, 'invalido'::text, 'inexistente'::text])
  );

-- Indice parcial so nos recusados: e a lista que a campanha precisa consultar
-- para nao disparar, e e pequena por construcao.
CREATE INDEX IF NOT EXISTS idx_lusha_contacts_email_recusado
  ON public.lusha_contacts (organization_id)
  WHERE email_validation_status IN ('invalido', 'inexistente');

COMMENT ON COLUMN public.lusha_contacts.email_validation_status IS
  'Veredito de email-verify: valido, invalido ou inexistente (SMTP recusou a caixa). Nulo = nunca verificado.';
COMMENT ON COLUMN public.lusha_contacts.email_validated_at IS
  'Quando o email_validation_status foi calculado.';

-- PoC C de docs/pesquisa-oss-linkedin-enrichment.md secao 9.
--
-- O CHECK de lusha_contacts.email_source (20261124070000) lista so
-- leadcontact, payload_emails, previous_job e lusha_reveal. O gerador de
-- candidatos por nome+dominio e uma quinta origem e precisa se identificar
-- como tal: sem isso a gravacao quebra justamente no sucesso da permutacao.

ALTER TABLE public.lusha_contacts DROP CONSTRAINT IF EXISTS lusha_contacts_email_source_chk;
ALTER TABLE public.lusha_contacts ADD CONSTRAINT lusha_contacts_email_source_chk
  CHECK (
    email_source IS NULL
    OR email_source = ANY (ARRAY[
      'leadcontact'::text,
      'payload_emails'::text,
      'previous_job'::text,
      'lusha_reveal'::text,
      'permutacao'::text
    ])
  );

COMMENT ON COLUMN public.lusha_contacts.email_source IS
  'De onde veio o email: leadcontact, payload_emails, previous_job, lusha_reveal ou permutacao (candidato gerado e confirmado por sondagem SMTP).';

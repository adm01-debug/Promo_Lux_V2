-- A-061: consumo de credito da revelacao de contato volta a ser registrado.
--
-- Causa: `lusha-reveal` grava a linha de consumo com `operation = 'reveal'`
-- (`_shared/lusha-credit-log.ts:32` — `LUSHA_REVEAL_OPERATION`), mas o CHECK de
-- `lusha_credit_usage_log` nunca listou esse rotulo. O insert era recusado com
-- 23514 e o erro so ia para o log da funcao (`logLushaCreditUsage` devolve
-- false de proposito, para nao derrubar a revelacao ja paga): o gasto sumia e o
-- teto por organizacao (`checkOrgCreditBudget`) nunca via essas chamadas.
--
-- Correcao: o CHECK passa a aceitar 'reveal', mantendo os rotulos ja aceitos.

ALTER TABLE public.lusha_credit_usage_log
  DROP CONSTRAINT IF EXISTS lusha_credit_usage_log_operation_check;

ALTER TABLE public.lusha_credit_usage_log
  ADD CONSTRAINT lusha_credit_usage_log_operation_check
  CHECK (operation = ANY (ARRAY[
    'reveal'::text,
    'search_contacts'::text,
    'enrich_contact'::text,
    'enrich_company'::text,
    'decision_makers'::text,
    'lookalike_contacts'::text,
    'lookalike_companies'::text,
    'signals_contacts'::text,
    'signals_companies'::text,
    'website_visits'::text
  ]));

COMMENT ON CONSTRAINT lusha_credit_usage_log_operation_check ON public.lusha_credit_usage_log IS
  'A-061: inclui reveal, o rotulo que lusha-reveal usa desde sempre (LUSHA_REVEAL_OPERATION). Rotulo novo no codigo exige rotulo novo aqui, senao o gasto deixa de ser registrado em silencio.';

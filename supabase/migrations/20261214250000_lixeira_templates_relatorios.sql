-- R1.5 (lado da lixeira): `email_templates` e `scheduled_reports` ganharam
-- `deleted_at` e passaram a ser apagadas de verdade pelo `purge_soft_deleted`
-- em `20261214130000_purge_ampliado_r1_5.sql`, mas ficaram de fora da lista de
-- tabelas permitidas da Lixeira. Consequencia medida no codigo:
--   * o DELETE dessas duas tabelas pelo `db.from(...)` do `withOrg` continua
--     sendo UPDATE `deleted_at = now()` (elas estao em SOFT_DELETE_TABLE_LIST);
--   * como `lixeira_tabela_permitida` so conhece 8 tabelas, `db.trash`,
--     `db.restore` e `db.hardDelete` recusavam qualquer chamada para elas;
--   * logo, o registro excluido ficava invisivel e irrecuperavel ate o expurgo
--     de 30 dias — o "recycle bin" do ADR-008 nao valia para as duas.
--
-- Esta migration acrescenta as duas a lista. O resto do contrato (admin da
-- organizacao, coluna de rotulo conferida contra o catalogo, escopo por
-- `organization_id`) e' identico ao da 20261202060900.
--
-- Cobertura: a funcao passa a listar as 10 tabelas com lixeira no front
-- (as 8 anteriores + estas duas). `organization_members` e `incidents` seguem
-- fora de proposito (historico de vinculo / auditoria).
create or replace function public.lixeira_tabela_permitida(_tabela text)
returns boolean
language sql
immutable
as $$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks',
    'email_templates','scheduled_reports'
  );
$$;

revoke all on function public.lixeira_tabela_permitida(text) from public;
revoke all on function public.lixeira_tabela_permitida(text) from anon, authenticated;

comment on function public.lixeira_tabela_permitida(text) is
  'Tabelas com lixeira (ADR-008). Precisa casar com SOFT_DELETE_TABLE_LIST de src/integrations/supabase/withOrg.ts: tabela fora daqui nao pode ser listada, restaurada nem expurgada pela Lixeira.';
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
-- Cobertura: a funcao passa a listar as 12 tabelas com lixeira no front
-- (as 8 anteriores + email_templates/scheduled_reports + teams/message_channels).
-- `organization_members` e `incidents` seguem fora de proposito (historico de
-- vinculo / auditoria).
create or replace function public.lixeira_tabela_permitida(_tabela text)
returns boolean
language sql
immutable
as $$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks',
    'email_templates','scheduled_reports',
    'teams','message_channels'
  );
$$;

revoke all on function public.lixeira_tabela_permitida(text) from public;
revoke all on function public.lixeira_tabela_permitida(text) from anon, authenticated;

comment on function public.lixeira_tabela_permitida(text) is
  'Tabelas com lixeira (ADR-008). Precisa casar com SOFT_DELETE_TABLE_LIST de src/integrations/supabase/withOrg.ts: tabela fora daqui nao pode ser listada, restaurada nem expurgada pela Lixeira.';

-- Q1: `teams` (A4, visibilidade por registro) e `message_channels` (G9,
-- mensageria multicanal) nasceram com `deleted_at` mas nunca entraram no
-- `purge_soft_deleted`: o DELETE pelo wrapper marcava `deleted_at` e a linha
-- ficava no banco para sempre (~/teste: 15 tabelas com a coluna, 11 expurgadas).
-- Aqui o expurgo de 30 dias passa a cobrir 13 tabelas — as 11 de
-- 20261214130000 + estas duas. `organization_members` e `incidents` continuam
-- de fora (historico de vinculo / auditoria).
create or replace function public.purge_soft_deleted()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  delete from public.companies          where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.deals              where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.campaigns          where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.workflows          where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.email_suppressions where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.email_accounts     where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.api_keys           where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.webhooks           where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.stakeholders       where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.email_templates    where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.scheduled_reports  where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.teams              where deleted_at is not null and deleted_at < now() - interval '30 days';
  delete from public.message_channels   where deleted_at is not null and deleted_at < now() - interval '30 days';
end;
$function$;

revoke all on function public.purge_soft_deleted() from public;
revoke all on function public.purge_soft_deleted() from anon, authenticated;

comment on function public.purge_soft_deleted() is
  'Expurgo de 30 dias das tabelas com soft delete (R1.5/Q1). Cobre exatamente as tabelas de lixeira_tabela_permitida mais stakeholders: organization_members e incidents nao sao expurgadas.';
-- R1.5: a lixeira (soft delete + purge) cobria 8 tabelas de 13 que tem
-- `deleted_at`. `email_templates` e `scheduled_reports` ja marcam
-- deleted_at na UI e nunca eram apagados de verdade; `stakeholders` tem
-- cascata segura (lead_scores CASCADE, demais SET NULL) e e dado pessoal.
--
-- Ficam FORA de proposito:
--   organization_members -> historico de vinculo (auditoria de acesso);
--   incidents            -> registro operacional/auditoria.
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
end;
$function$;

comment on function public.purge_soft_deleted() is
  'Apaga definitivamente registros com deleted_at mais antigo que 30 dias. Cobre 11 tabelas: companies, deals, campaigns, workflows, email_suppressions, email_accounts, api_keys, webhooks, stakeholders, email_templates, scheduled_reports. organization_members e incidents ficam fora por serem historico/auditoria.';
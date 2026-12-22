CREATE OR REPLACE FUNCTION public.purge_soft_deleted()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

CREATE OR REPLACE FUNCTION public.lixeira_tabela_permitida(_tabela text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks',
    'email_templates','scheduled_reports',
    'teams','message_channels'
  );
$function$

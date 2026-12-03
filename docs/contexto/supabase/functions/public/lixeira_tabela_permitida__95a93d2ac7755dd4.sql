CREATE OR REPLACE FUNCTION public.lixeira_tabela_permitida(_tabela text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks'
  );
$function$

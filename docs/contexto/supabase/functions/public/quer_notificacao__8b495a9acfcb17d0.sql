CREATE OR REPLACE FUNCTION public.quer_notificacao(_user_id uuid, _type text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  with chave as (
    select case lower(coalesce(_type, ''))
      when 'signal'            then 'signal_notifs'
      when 'sinais'            then 'signal_notifs'
      when 'scrape'            then 'scrape_notifs'
      when 'scraping'          then 'scrape_notifs'
      when 'scrape_completed'  then 'scrape_notifs'
      when 'weekly_report'     then 'weekly_report'
      when 'relatorio_semanal' then 'weekly_report'
      when 'email'             then 'email_notifs'
      when 'enrichment'        then 'enrichment_notifs'
      when 'task_due'          then 'task_notifs'
      else null
    end as k
  )
  select case
    -- Tipo sem preferência (inclusive 'system'): sempre avisa.
    when (select k from chave) is null then true
    else coalesce(
      (
        select (p.notification_prefs ->> (select k from chave))::boolean
        from public.profiles p
        where p.id = _user_id
      ),
      -- Sem perfil ou sem a chave: o padrão da coluna é tudo ligado menos o
      -- relatório semanal.
      (select k from chave) <> 'weekly_report'
    )
  end;
$function$

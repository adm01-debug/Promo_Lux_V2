-- ---------------------------------------------------------------------------
-- A-058 — os avisos gerados pelo BANCO passam a respeitar a preferência
-- ---------------------------------------------------------------------------
-- MEDIDO: a tela de Configurações → Notificações grava
-- `profiles.notification_prefs` e três edges consultam a preferência antes de
-- enviar (`_shared/notification-preferences.ts` em `lusha-search`,
-- `gmaps-proxy`, `send-scheduled-reports`). Os avisos que nascem no banco não
-- consultavam nada: quem desligava o switch continuava recebendo.
--
-- Funções do banco que escrevem em `public.notifications` e são do usuário
-- (as demais — DLQ, SLA, cron parado, vault, partições — são alerta
-- operacional de falha e ficam de fora de propósito; silenciar esconderia
-- incidente):
--   • notify_on_enrichment        → type 'enrichment'  (empresa enriquecida)
--   • notify_on_workflow_complete → type 'system'/'signal' (automação)
--   • notificar_tarefas_vencidas  → type 'task_due'    (lembrete de tarefa)
--
-- Desenho: uma única porta no banco, `public.quer_notificacao(user, tipo)`,
-- com o MESMO mapeamento tipo → chave que o módulo TypeScript usa, mais as
-- duas chaves novas (`enrichment_notifs`, `task_notifs`) que ganham switch na
-- tela nesta mesma entrega. Tipo desconhecido e `system` respondem `true`:
-- aviso perdido é pior que aviso a mais.
--
-- Idempotente: `create or replace` em tudo.
-- ---------------------------------------------------------------------------

create or replace function public.quer_notificacao(_user_id uuid, _type text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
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
$$;

comment on function public.quer_notificacao(uuid, text) is
  'A-058: diz se o usuário quer receber aviso daquele `notifications.type`, lendo profiles.notification_prefs. Tipo sem preferência (e alerta operacional `system`) responde true.';

revoke all on function public.quer_notificacao(uuid, text) from public, anon;
grant execute on function public.quer_notificacao(uuid, text) to authenticated, service_role;

-- --- empresa enriquecida ---------------------------------------------------
create or replace function public.notify_on_enrichment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
BEGIN
  IF NEW.enriched = true AND (OLD.enriched IS NULL OR OLD.enriched = false)
     AND public.quer_notificacao(NEW.user_id, 'enrichment') THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, metadata)
    VALUES (
      NEW.organization_id,
      NEW.user_id,
      'enrichment',
      'Empresa enriquecida',
      'A empresa "' || NEW.name || '" foi enriquecida com sucesso.',
      jsonb_build_object('company_id', NEW.id, 'company_name', NEW.name)
    );
  END IF;
  RETURN NEW;
END;
$$;

revoke all on function public.notify_on_enrichment() from public, anon;

-- --- automação concluída ou falha ------------------------------------------
create or replace function public.notify_on_workflow_complete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
DECLARE
  wf_name text;
  v_type  text;
BEGIN
  IF NEW.status IN ('completed', 'failed') AND (OLD.status IS NULL OR OLD.status NOT IN ('completed', 'failed')) THEN
    v_type := CASE WHEN NEW.status = 'completed' THEN 'system' ELSE 'signal' END;
    IF NOT public.quer_notificacao(NEW.user_id, v_type) THEN
      RETURN NEW;
    END IF;

    SELECT name INTO wf_name FROM public.workflows WHERE id = NEW.workflow_id;

    INSERT INTO public.notifications (organization_id, user_id, type, title, message, metadata)
    VALUES (
      NEW.organization_id,
      NEW.user_id,
      v_type,
      CASE WHEN NEW.status = 'completed' THEN 'Workflow concluído' ELSE 'Workflow falhou' END,
      'O workflow "' || COALESCE(wf_name, 'Sem nome') || '" ' ||
        CASE WHEN NEW.status = 'completed' THEN 'foi concluído com sucesso.' ELSE 'falhou: ' || COALESCE(NEW.error_message, 'erro desconhecido.') END,
      jsonb_build_object('workflow_id', NEW.workflow_id, 'run_id', NEW.id, 'status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

revoke all on function public.notify_on_workflow_complete() from public, anon;

-- --- lembrete de tarefa ----------------------------------------------------
create or replace function public.notificar_tarefas_vencidas()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  t record;
  total integer := 0;
begin
  for t in
    select id, user_id, organization_id, title, deal_id, due_at
    from public.deal_tasks
    where completed = false
      and reminded = false
      and remind_at is not null
      and remind_at <= now()
      and (snoozed_until is null or snoozed_until <= now())
    order by remind_at
    limit 500
  loop
    -- A tarefa é marcada como lembrada de qualquer forma: quem desligou o
    -- aviso não deve receber o mesmo lembrete atrasado se religar depois.
    if public.quer_notificacao(t.user_id, 'task_due') then
      insert into public.notifications (user_id, organization_id, type, title, message, metadata)
      values (
        t.user_id,
        t.organization_id,
        'task_due',
        'Lembrete de tarefa',
        t.title,
        jsonb_build_object('deal_task_id', t.id, 'deal_id', t.deal_id, 'due_at', t.due_at)
      );
      total := total + 1;
    end if;

    update public.deal_tasks set reminded = true where id = t.id;
  end loop;

  return total;
end;
$$;

revoke all on function public.notificar_tarefas_vencidas() from public, anon;

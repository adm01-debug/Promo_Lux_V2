-- B4 (segunda metade): o lembrete de tarefa vivia so no navegador
-- (useTaskReminders, DealsView). Tarefa vencia com a aba fechada e ninguem era
-- avisado. Este cron materializa o lembrete na tabela `notifications`, que tem
-- Realtime/PWA por cima, e marca `reminded` para nao repetir.

-- 1. `notifications` passa a aceitar o tipo de lembrete de tarefa.
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type = any (array['system','signal','scrape','enrichment','discovery','task_due']::text[]));

-- 2. Rotina de despacho. Idempotente: so pega `reminded = false` e marca junto
--    com o insert, na mesma transacao do job.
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
    insert into public.notifications (user_id, organization_id, type, title, message, metadata)
    values (
      t.user_id,
      t.organization_id,
      'task_due',
      'Lembrete de tarefa',
      t.title,
      jsonb_build_object('deal_task_id', t.id, 'deal_id', t.deal_id, 'due_at', t.due_at)
    );

    update public.deal_tasks set reminded = true where id = t.id;
    total := total + 1;
  end loop;

  return total;
end;
$$;

revoke all on function public.notificar_tarefas_vencidas() from public, anon, authenticated;
grant execute on function public.notificar_tarefas_vencidas() to service_role;

comment on function public.notificar_tarefas_vencidas() is
  'Cria a notificacao dos lembretes de tarefa vencidos e marca reminded. Roda a cada 5 min pelo cron.';

-- 3. Cron. A chave e resolvida no vault em tempo de execucao para o replay do
--    zero aplicar em banco efemero sem o secret.
select cron.schedule('notificar-tarefas-5min', '*/5 * * * *',
  $job$ select public.notificar_tarefas_vencidas(); $job$);

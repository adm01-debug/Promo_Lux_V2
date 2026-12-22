CREATE OR REPLACE FUNCTION public.notificar_tarefas_vencidas()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

-- B4 de docs/auditoria-planejado/02-gaps-enterprise.md: a tarefa do negocio so tinha
-- titulo, prazo e lembrete. Sem responsavel, recorrencia e soneca o painel servia
-- apenas para lista pessoal e a tarefa vencia sem ninguem saber que era sua.

alter table public.deal_tasks
  add column if not exists assigned_to uuid references auth.users(id) on delete set null,
  add column if not exists recurrence text not null default 'none',
  add column if not exists snoozed_until timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'deal_tasks_recurrence_check'
      and conrelid = 'public.deal_tasks'::regclass
  ) then
    alter table public.deal_tasks
      add constraint deal_tasks_recurrence_check
      check (recurrence in ('none', 'daily', 'weekly', 'monthly'));
  end if;
end $$;

create index if not exists idx_deal_tasks_responsavel
  on public.deal_tasks (organization_id, assigned_to, completed);

comment on column public.deal_tasks.assigned_to is
  'Membro da organizacao responsavel pela tarefa; nulo = responsavel e o dono (user_id).';
comment on column public.deal_tasks.recurrence is
  'none | daily | weekly | monthly. Ao concluir, a proxima ocorrencia e criada.';
comment on column public.deal_tasks.snoozed_until is
  'Lembrete silenciado ate este instante.';

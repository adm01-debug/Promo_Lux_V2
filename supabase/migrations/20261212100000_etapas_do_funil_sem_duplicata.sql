-- Funil de vendas com etapas duplicadas.
--
-- Diagnóstico em produção (Management API, 2026-12-12):
--   org 6cd7921e-5753-40e5-a1c0-69ebc9c2f946 tinha 12 etapas = 6 nomes repetidos
--   em posições 0..5, todas do mesmo usuário, criadas com 5 ms de diferença
--   (13:44:35.407 e .413). Isto é `create_default_deal_stages` rodando duas
--   vezes em paralelo: a função só verificava `user_id` e não serializava nada,
--   então duas transações concorrentes viam o funil vazio e inseriam 6 etapas
--   cada uma. Efeito no negócio: coluna repetida no kanban e a probabilidade da
--   etapa contada duas vezes no forecast.
--
-- Correção: consolida o que já está duplicado, impede a duplicata no banco
-- (índice único por organização + nome) e reescreve o seed com guarda por
-- organização e trava de transação.

-- 1. Consolida duplicatas: mantém a etapa mais antiga de cada (organização, nome),
--    reaponta os negócios para ela e remove as demais.
--    Transação explícita: a tabela de trabalho abaixo morre no commit, então a
--    consolidação não pode ficar separada em statements autocommit.
begin;

create temp table _etapa_duplicada on commit drop as
select t.duplicada, t.manter
from (
  select id as duplicada,
         first_value(id) over (
           partition by organization_id, lower(btrim(name))
           order by created_at, id
         ) as manter,
         row_number() over (
           partition by organization_id, lower(btrim(name))
           order by created_at, id
         ) as rn
  from public.deal_stages
) t
where rn > 1;

update public.deals d
   set stage_id = m.manter
  from _etapa_duplicada m
 where d.stage_id = m.duplicada;

delete from public.deal_stages s
 using _etapa_duplicada m
 where s.id = m.duplicada;

drop table if exists _etapa_duplicada;

-- 2. Nome de etapa passa a ser único dentro da organização.
create unique index if not exists deal_stages_org_nome_uk
  on public.deal_stages (organization_id, lower(btrim(name)));

-- 3. Seed padrão: guarda por organização (o funil é da organização, não de quem
--    abriu a tela) e trava de transação para duas abas não criarem duas vezes.
create or replace function public.create_default_deal_stages(_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_catalog'
as $function$
declare
  v_org uuid;
begin
  if auth.role() is distinct from 'service_role'
     and (auth.uid() is null or _user_id is distinct from auth.uid()) then
    raise exception 'Acesso negado: só é permitido criar etapas para o próprio usuário';
  end if;

  v_org := public.default_org_for_current_user();
  if v_org is null then
    select organization_id into v_org
      from public.organization_members
     where user_id = _user_id
     order by created_at asc
     limit 1;
  end if;

  if v_org is null then
    raise exception 'Organização não encontrada para o usuário %', _user_id;
  end if;

  -- Serializa chamadas da mesma organização: sem o lock as duas transações
  -- concorrentes veem o funil vazio (foi assim que nasceram as 12 etapas).
  perform pg_advisory_xact_lock(hashtext('deal_stages:' || v_org::text));

  if exists (select 1 from public.deal_stages where organization_id = v_org) then
    return;
  end if;

  insert into public.deal_stages (organization_id, user_id, name, color, position, probability, type)
  select v_org, _user_id, t.nome, t.cor, t.pos, t.prob, t.tipo
    from (values
      ('Lead',        '#94A3B8', 0,  10, 'open'),
      ('Qualificado', '#3B82F6', 1,  25, 'open'),
      ('Proposta',    '#A855F7', 2,  50, 'open'),
      ('Negociação',  '#F59E0B', 3,  75, 'open'),
      ('Ganho',       '#10B981', 4, 100, 'won'),
      ('Perdido',     '#EF4444', 5,   0, 'lost')
    ) as t(nome, cor, pos, prob, tipo)
  on conflict do nothing;
end;
$function$;

commit;
-- ---------------------------------------------------------------------------
-- Re-enriquecimento automatico (gap D8 do docs/auditoria-planejado)
-- ---------------------------------------------------------------------------
-- O `cnpj-enrich-worker` so drena a fila `cnpj_enrich_queue`: empresa ja
-- enriquecida nunca volta para a fila, entao dado de CNPJ envelhece para sempre
-- (situacao cadastral, nome fantasia, CNAE mudam). Este job reenfileira a base
-- vencida uma vez por dia.
--
-- Regras:
--   * so entra empresa com CNPJ valido de 14 digitos — a API de CNPJ nao
--     resolve empresa sem CNPJ, e a fila tem CHECK de 14 digitos;
--   * vencida = nunca enriquecida OU sem toque na linha ha mais de `p_dias`.
--     A tabela nao guarda `enriched_at`; o enriquecimento grava na propria
--     linha, entao `updated_at` e o marcador de "ultima vez que soubemos algo";
--   * nao duplica: pula CNPJ que ja esta pending/processing na fila;
--   * `p_limite` evita rajada de centenas de chamadas no mesmo minuto.
-- ---------------------------------------------------------------------------

create or replace function public.reenfileirar_enriquecimento(
  p_dias integer default 90,
  p_limite integer default 200
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
begin
  with alvo as (
    select distinct regexp_replace(c.cnpj, '\D', '', 'g') as cnpj_limpo
    from public.companies c
    where c.deleted_at is null
      and c.cnpj is not null
      and length(regexp_replace(c.cnpj, '\D', '', 'g')) = 14
      and (
        coalesce(c.enriched, false) = false
        or c.updated_at < now() - make_interval(days => greatest(p_dias, 1))
      )
      and not exists (
        select 1
        from public.cnpj_enrich_queue q
        where q.cnpj = regexp_replace(c.cnpj, '\D', '', 'g')
          and q.status in ('pending', 'processing')
      )
    limit greatest(p_limite, 1)
  ), inseridos as (
    insert into public.cnpj_enrich_queue (cnpj, status, source)
    select a.cnpj_limpo, 'pending', 'refresh-automatico'
    from alvo a
    returning 1
  )
  select count(*) into v_total from inseridos;

  return v_total;
end;
$$;

comment on function public.reenfileirar_enriquecimento(integer, integer) is
  'Reenfileira empresas com CNPJ vencido (nunca enriquecidas ou updated_at antigo). Retorna quantas entradas criou.';

-- Chamada apenas pelo cron (owner postgres) e por service_role: nao e RPC de UI.
revoke all on function public.reenfileirar_enriquecimento(integer, integer) from public;
revoke all on function public.reenfileirar_enriquecimento(integer, integer) from anon;
revoke all on function public.reenfileirar_enriquecimento(integer, integer) from authenticated;
grant execute on function public.reenfileirar_enriquecimento(integer, integer) to service_role;

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: reenfileirar-enriquecimento-diario nao agendado';
    return;
  end if;

  if to_regclass('public.cnpj_enrich_queue') is null then
    raise notice 'cnpj_enrich_queue ausente: reenfileirar-enriquecimento-diario nao agendado';
    return;
  end if;

  begin
    perform cron.unschedule('reenfileirar-enriquecimento-diario');
  exception
    when others then
      null; -- job ainda nao existia
  end;

  perform cron.schedule(
    'reenfileirar-enriquecimento-diario',
    '32 4 * * *',
    $cron$ select public.reenfileirar_enriquecimento(90, 200); $cron$
  );
end $$;

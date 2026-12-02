-- Prova de fechamento do vazamento entre clientes da pagina publica /status
-- (etapa 068 do plano de QA). Roda em Postgres DESCARTAVEL, nunca em producao:
--
--   npm run db:start && supabase migration up --local
--   psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/status_page_incidente_publico.sql
--
-- Tudo roda dentro de uma transacao com ROLLBACK no fim: nao deixa residuo.
-- Qualquer assercao falsa aborta com exit code != 0.
\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email) values
  ('f0000000-0000-4000-8000-00000000000a', 'admin-a@teste.local'),
  ('f0000000-0000-4000-8000-00000000000b', 'admin-b@teste.local'),
  ('f0000000-0000-4000-8000-00000000000c', 'sdr-b@teste.local')
on conflict (id) do nothing;

insert into public.organizations (id, name, slug, owner_id) values
  ('f1000000-0000-4000-8000-00000000000a', 'Teste Cliente A', 'teste-cliente-a-068',
   'f0000000-0000-4000-8000-00000000000a'),
  ('f1000000-0000-4000-8000-00000000000b', 'Teste Cliente B', 'teste-cliente-b-068',
   'f0000000-0000-4000-8000-00000000000b');

-- Admin de cada organizacao + um membro `sdr` na organizacao B (quem NAO pode
-- divulgar). O dono da organizacao pode ja entrar como admin por trigger, por
-- isso o `on conflict do nothing`.
insert into public.organization_members (organization_id, user_id, role) values
  ('f1000000-0000-4000-8000-00000000000a', 'f0000000-0000-4000-8000-00000000000a', 'admin'),
  ('f1000000-0000-4000-8000-00000000000b', 'f0000000-0000-4000-8000-00000000000b', 'admin'),
  ('f1000000-0000-4000-8000-00000000000b', 'f0000000-0000-4000-8000-00000000000c', 'sdr')
on conflict do nothing;

-- Incidente da organizacao B, texto livre escrito pelo cliente, NAO divulgado.
insert into public.incidents (id, organization_id, user_id, title, body, impact, status, started_at)
values ('f2000000-0000-4000-8000-00000000000b', 'f1000000-0000-4000-8000-00000000000b',
        'f0000000-0000-4000-8000-00000000000b',
        'INTERNO B: nome do cliente final no titulo',
        'Texto interno da organizacao B.', 'major', 'investigating', now() - interval '1 day');

-- Identidade de quem chama, nos dois formatos que `auth.uid()` ja usou
-- (`request.jwt.claim.sub` antigo e `request.jwt.claims` em JSON).
create or replace function pg_temp.atuar_como(_uid text) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(_uid, ''), true);
  perform set_config('request.jwt.claims',
    case when _uid is null then '' else format('{"sub":"%s","role":"authenticated"}', _uid) end, true);
end $$;

-- 1. Default fecha: incidente novo nasce interno.
do $$
begin
  if (select is_public from public.incidents
      where id = 'f2000000-0000-4000-8000-00000000000b') is not false then
    raise exception 'FALHOU 1: incidente novo deveria nascer com is_public = false';
  end if;
end $$;

-- 2. Com is_public = false, o payload anonimo NAO traz o incidente de outra org.
do $$
declare titulos jsonb;
begin
  set local role anon;
  select coalesce(jsonb_agg(i->>'title'), '[]'::jsonb)
    into titulos
    from jsonb_array_elements(public.get_public_status()->'incidents') i;
  reset role;
  if titulos @> '["INTERNO B: nome do cliente final no titulo"]'::jsonb then
    raise exception 'FALHOU 2: incidente interno de outra organizacao apareceu no payload publico: %', titulos;
  end if;
end $$;

-- 3. Membro sem papel de admin NAO consegue divulgar (trigger no banco).
do $$
declare recusado boolean := false;
begin
  perform pg_temp.atuar_como('f0000000-0000-4000-8000-00000000000c');
  set local role authenticated;
  begin
    update public.incidents set is_public = true
      where id = 'f2000000-0000-4000-8000-00000000000b';
  exception when insufficient_privilege then
    recusado := true;
  end;
  reset role;
  if not recusado then
    raise exception 'FALHOU 3: membro sem papel de admin nao foi recusado ao divulgar o incidente';
  end if;
  if (select is_public from public.incidents
      where id = 'f2000000-0000-4000-8000-00000000000b') is not false then
    raise exception 'FALHOU 3b: is_public mudou apesar da recusa';
  end if;
end $$;

-- 4. Admin da propria organizacao consegue divulgar, e o incidente aparece.
do $$
declare titulos jsonb;
begin
  perform pg_temp.atuar_como('f0000000-0000-4000-8000-00000000000b');
  set local role authenticated;
  update public.incidents set is_public = true
    where id = 'f2000000-0000-4000-8000-00000000000b';
  reset role;
  if (select is_public from public.incidents
      where id = 'f2000000-0000-4000-8000-00000000000b') is not true then
    raise exception 'FALHOU 4a: admin da organizacao nao conseguiu divulgar o incidente';
  end if;
  perform pg_temp.atuar_como(null);

  set local role anon;
  select coalesce(jsonb_agg(i->>'title'), '[]'::jsonb)
    into titulos
    from jsonb_array_elements(public.get_public_status()->'incidents') i;
  reset role;
  if not (titulos @> '["INTERNO B: nome do cliente final no titulo"]'::jsonb) then
    raise exception 'FALHOU 4: incidente com is_public = true nao apareceu no payload publico: %', titulos;
  end if;
end $$;

-- 5. anon continua sem leitura direta na tabela (so pelas RPCs).
do $$
declare recusado boolean := false;
begin
  set local role anon;
  begin
    perform 1 from public.incidents limit 1;
  exception when insufficient_privilege then
    recusado := true;
  end;
  reset role;
  if not recusado then
    raise exception 'FALHOU 5: anon conseguiu ler public.incidents direto';
  end if;
end $$;

select 'OK: etapa 068 -- incidente interno de outra organizacao nao sai no payload publico; com is_public = true sai' as resultado;

rollback;

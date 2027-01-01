-- Prova da etapa E124: servidor e banco obedecem a matriz de permissoes.
--
-- "Testes por papel recusam o que a matriz proibe." Roda em Postgres
-- DESCARTAVEL (banco de ensaio), nunca em producao:
--
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/e124_matriz_por_papel.sql
--
-- Tudo roda numa transacao com ROLLBACK no fim: nao deixa residuo.
-- Cada assercao falsa aborta, e o psql sai com código != 0.
--
-- Por que aqui e nao no vitest: o vitest testa a matriz em TypeScript
-- (src/lib/permissions.ts). Ele nao ve o banco. O que protege o dado e a RLS,
-- entao a prova precisa falar com o banco como o PostgREST fala: papel
-- `authenticated` + auth.uid() do token.
\set ON_ERROR_STOP on
begin;

-- Organizacao + um membro de cada papel da matriz.
insert into auth.users (id, email) values
  ('e1240000-0000-4000-8000-0000000000a1', 'admin-e124@teste.local'),
  ('e1240000-0000-4000-8000-0000000000a2', 'manager-e124@teste.local'),
  ('e1240000-0000-4000-8000-0000000000a3', 'sdr-e124@teste.local'),
  ('e1240000-0000-4000-8000-0000000000a4', 'viewer-e124@teste.local')
on conflict (id) do nothing;

insert into public.organizations (id, name, slug, owner_id) values
  ('e1241000-0000-4000-8000-000000000001', 'Teste E124', 'teste-e124',
   'e1240000-0000-4000-8000-0000000000a1')
on conflict (id) do nothing;

insert into public.organization_members (organization_id, user_id, role) values
  ('e1241000-0000-4000-8000-000000000001', 'e1240000-0000-4000-8000-0000000000a1', 'admin'),
  ('e1241000-0000-4000-8000-000000000001', 'e1240000-0000-4000-8000-0000000000a2', 'manager'),
  ('e1241000-0000-4000-8000-000000000001', 'e1240000-0000-4000-8000-0000000000a3', 'sdr'),
  ('e1241000-0000-4000-8000-000000000001', 'e1240000-0000-4000-8000-0000000000a4', 'viewer')
on conflict do nothing;

-- Empresa existente da organizacao, criada pelo admin, para os UPDATE/DELETE.
insert into public.companies (id, organization_id, user_id, name) values
  ('e1242000-0000-4000-8000-000000000001', 'e1241000-0000-4000-8000-000000000001',
   'e1240000-0000-4000-8000-0000000000a1', 'Empresa da prova E124')
on conflict (id) do nothing;

-- Identidade de quem chama, nos dois formatos que auth.uid() le.
create or replace function pg_temp.atuar_como(_uid text) returns void
language plpgsql as $$
begin
  perform set_config($q$request.jwt.claims$q$,
    case when _uid is null then '' else format('{"sub":"%s","role":"authenticated"}', _uid) end,
    false);
  perform set_config($q$request.jwt.claim.sub$q$, coalesce(_uid, ''), false);
  raise notice 'atuar_como uid=% claims=% local=% role=%', _uid, current_setting('request.jwt.claims', true), current_setting('request.jwt.claim.sub', true), current_setting('role', true);
end $$;

-- Tenta uma operacao no papel `authenticated` e diz se o banco RECUSOU.
-- UPDATE/DELETE que nao enxerga linha devolve 0 (nao levanta), entao a recusa
-- e o par (erro) OU (nada alterado). As duas contam como "recusado".
-- Tenta uma operacao no papel `authenticated` e diz se o banco RECUSOU.
-- UPDATE/DELETE que nao enxerga linha devolve 0 (nao levanta), entao a recusa
-- e o par (erro) OU (nada alterado). As duas contam como "recusado".
create or replace function pg_temp.recusou(_uid text, _sql text) returns boolean
language plpgsql as $$
declare n bigint;
begin
  perform pg_temp.atuar_como(_uid);
  perform set_config('row_security', 'on', false);
  set local role authenticated;
  raise notice 'DBG sess: sub=% claims=% user=%', current_setting('request.jwt.claim.sub', true), current_setting('request.jwt.claims', true), session_user;
  if _sql ilike 'delete from public.companies where id = ''e1242000%' then raise notice 'DBG pre: role=% hp_delete=% hp_update=% eh_admin=% org_admin=% has_role_admin=%', current_user, (select has_permission('e1241000-0000-4000-8000-000000000001','e1240000-0000-4000-8000-0000000000a3','companies','delete')), (select has_permission('e1241000-0000-4000-8000-000000000001','e1240000-0000-4000-8000-0000000000a3','companies','update')), (select has_org_role('e1241000-0000-4000-8000-000000000001','e1240000-0000-4000-8000-0000000000a3','admin')), (select role from organization_members where organization_id='e1241000-0000-4000-8000-000000000001' and user_id='e1240000-0000-4000-8000-0000000000a3'), (select has_role(auth.uid(),'admin'::app_role)); end if;
  begin
    execute _sql;
    get diagnostics n = row_count;
    if _sql ilike 'delete from public.companies where id = ''e1242000%' then raise notice 'DBG rls: relrowsecurity=% force=% current_user=%', (select relrowsecurity from pg_class where relname='companies'), (select relforcerowsecurity from pg_class where relname='companies'), current_user; end if;
    if _sql ilike 'delete from public.companies where id = ''e1242000%' then raise notice 'DBG dentro: n=% role=% row_security=%', n, current_user, current_setting('row_security', true); end if;
    reset role;
    if _sql ilike 'delete from public.companies where id = ''e1242000%' then raise notice 'DBG pos: n=% role=% row_security=% is_super=%', n, current_user, current_setting('row_security', true), current_setting('is_superuser', true); end if;
    return n = 0;
  exception
    when insufficient_privilege then
      raise notice 'DBG exc insufficient_privilege uid=%', _uid;
      reset role;
      return true;
    when others then
      reset role;
      raise;
  end;
end $$;
-- =========================================================================
-- C1. A matriz do banco e a matriz do codigo sao a mesma.
--     Qualquer divergencia aqui e o banco abrindo o que a tela proibe (ou o
--     contrario: a tela mostrando botao que o banco vai recusar).
-- =========================================================================
do $$
declare
  -- Copia literal de PERMISSION_MATRIX (src/lib/permissions.ts).
  esperado jsonb := $j$[
    {"resource":"companies",   "papel":"admin",   "v":true,  "c":true,  "u":true,  "x":true },
    {"resource":"companies",   "papel":"manager", "v":true,  "c":true,  "u":true,  "x":true },
    {"resource":"companies",   "papel":"sdr",     "v":true,  "c":true,  "u":true,  "x":false},
    {"resource":"companies",   "papel":"viewer",  "v":true,  "c":false, "u":false, "x":false},
    {"resource":"integrations","papel":"admin",   "v":true,  "c":true,  "u":true,  "x":true },
    {"resource":"integrations","papel":"manager", "v":false, "c":false, "u":false, "x":false},
    {"resource":"integrations","papel":"sdr",     "v":false, "c":false, "u":false, "x":false},
    {"resource":"integrations","papel":"viewer",  "v":false, "c":false, "u":false, "x":false},
    {"resource":"members",     "papel":"admin",   "v":true,  "c":true,  "u":true,  "x":true },
    {"resource":"members",     "papel":"manager", "v":true,  "c":false, "u":false, "x":false},
    {"resource":"members",     "papel":"sdr",     "v":true,  "c":false, "u":false, "x":false},
    {"resource":"members",     "papel":"viewer",  "v":true,  "c":false, "u":false, "x":false},
    {"resource":"invites",     "papel":"admin",   "v":true,  "c":true,  "u":true,  "x":true },
    {"resource":"invites",     "papel":"manager", "v":true,  "c":false, "u":false, "x":false},
    {"resource":"invites",     "papel":"sdr",     "v":true,  "c":false, "u":false, "x":false},
    {"resource":"invites",     "papel":"viewer",  "v":true,  "c":false, "u":false, "x":false},
    {"resource":"audit_logs",  "papel":"admin",   "v":true,  "c":false, "u":false, "x":false},
    {"resource":"audit_logs",  "papel":"manager", "v":true,  "c":false, "u":false, "x":false},
    {"resource":"audit_logs",  "papel":"sdr",     "v":false, "c":false, "u":false, "x":false},
    {"resource":"audit_logs",  "papel":"viewer",  "v":false, "c":false, "u":false, "x":false}
  ]$j$;
  e record;
  d record;
begin
  for e in select * from jsonb_to_recordset(esperado)
      as t(resource text, papel text, v boolean, c boolean, u boolean, x boolean) loop
    select * into d from public.default_role_permissions()
      where role = e.papel::app_role and resource = e.resource;
    if not found then
      raise exception 'FALHOU C1: matriz do banco sem linha para (%, %). O banco nao conhece essa combinacao.',
        e.resource, e.papel;
    end if;
    if d.can_view is distinct from e.v
       or d.can_create is distinct from e.c
       or d.can_update is distinct from e.u
       or d.can_delete is distinct from e.x then
      raise exception
        'FALHOU C1: (%, %) divergiu. codigo: ver=% criar=% editar=% excluir=% | banco: ver=% criar=% editar=% excluir=%',
        e.resource, e.papel, e.v, e.c, e.u, e.x,
        d.can_view, d.can_create, d.can_update, d.can_delete;
    end if;
  end loop;
end $$;

-- =========================================================================
-- C2. Dados de negocio: sdr cria e edita, mas NAO exclui empresa.
--     A matriz diz `companies.delete = admin, manager`. Se o sdr apagar,
--     a linha some e o negocio perde o cadastro.
-- =========================================================================
do $$
begin
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a3',
    $q$delete from public.companies where id = 'e1242000-0000-4000-8000-000000000001'$q$) = false then
    raise exception 'FALHOU C2: sdr conseguiu EXCLUIR empresa, e a matriz proibe (companies.delete = admin, manager)';
  end if;

  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a3',
    $q$update public.companies set name = 'sdr renomeou' where id = 'e1242000-0000-4000-8000-000000000001'$q$) then
    raise exception 'FALHOU C2: sdr NAO conseguiu EDITAR empresa, e a matriz permite (companies.edit = sdr)';
  end if;

  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a2',
    $q$update public.companies set name = 'manager renomeou' where id = 'e1242000-0000-4000-8000-000000000001'$q$) then
    raise exception 'FALHOU C2: manager NAO conseguiu EDITAR empresa, e a matriz permite';
  end if;
end $$;

-- =========================================================================
-- C3. Viewer nao escreve nada.
-- =========================================================================
do $$
begin
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a4',
    $q$insert into public.companies (organization_id, name) values ('e1241000-0000-4000-8000-000000000001', 'viewer criou')$q$) = false then
    raise exception 'FALHOU C3: viewer conseguiu CRIAR empresa, e a matriz proibe';
  end if;
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a4',
    $q$update public.companies set name = 'viewer editou' where id = 'e1242000-0000-4000-8000-000000000001'$q$) = false then
    raise exception 'FALHOU C3: viewer conseguiu EDITAR empresa, e a matriz proibe';
  end if;
end $$;

-- =========================================================================
-- C4. Integracoes (webhooks) sao do admin. Manager nao cria, sdr nao cria.
--     Aqui mora o canal de saida para os outros sistemas: quem nao e admin
--     nao pode apontar um webhook para fora.
-- =========================================================================
do $$
begin
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a2',
    $q$insert into public.webhooks (organization_id, name, url, events) values ('e1241000-0000-4000-8000-000000000001', 'wh manager', 'https://exemplo.invalid/h', '{companies.insert}')$q$) = false then
    raise exception 'FALHOU C4: manager conseguiu CRIAR webhook, e a matriz da integracoes so ao admin';
  end if;
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a3',
    $q$insert into public.webhooks (organization_id, name, url, events) values ('e1241000-0000-4000-8000-000000000001', 'wh sdr', 'https://exemplo.invalid/h', '{companies.insert}')$q$) = false then
    raise exception 'FALHOU C4: sdr conseguiu CRIAR webhook, e a matriz da integracoes so ao admin';
  end if;
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a1',
    $q$insert into public.webhooks (organization_id, name, url, events) values ('e1241000-0000-4000-8000-000000000001', 'wh admin', 'https://exemplo.invalid/h', '{companies.insert}')$q$) then
    raise exception 'FALHOU C4: admin NAO conseguiu criar webhook, e a matriz permite';
  end if;
end $$;

-- =========================================================================
-- C5. Convites: quem nao e admin nao convida (e por isso nao abre a porta).
-- =========================================================================
do $$
begin
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a3',
    $q$insert into public.organization_invites (organization_id, created_by) values ('e1241000-0000-4000-8000-000000000001', 'e1240000-0000-4000-8000-0000000000a3')$q$) = false then
    raise exception 'FALHOU C5: sdr conseguiu CRIAR convite, e invites.create e so do admin';
  end if;
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a2',
    $q$insert into public.organization_invites (organization_id, created_by) values ('e1241000-0000-4000-8000-000000000001', 'e1240000-0000-4000-8000-0000000000a2')$q$) = false then
    raise exception 'FALHOU C5: manager conseguiu CRIAR convite, e invites.create e so do admin';
  end if;
end $$;

-- =========================================================================
-- C6. Auditoria: sdr e viewer nao leem a trilha; manager e admin leem.
-- =========================================================================
do $$
begin
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a3',
    $q$select 1 from public.audit_logs where organization_id = 'e1241000-0000-4000-8000-000000000001'$q$) = false then
    raise exception 'FALHOU C6: sdr conseguiu LER audit_logs, e audit_logs.view nao inclui sdr';
  end if;
  if pg_temp.recusou('e1240000-0000-4000-8000-0000000000a4',
    $q$select 1 from public.audit_logs where organization_id = 'e1241000-0000-4000-8000-000000000001'$q$) = false then
    raise exception 'FALHOU C6: viewer conseguiu LER audit_logs, e audit_logs.view nao inclui viewer';
  end if;
end $$;

-- =========================================================================
-- C7. Empresa ativa: o default de organization_id é a organizacao do usuario.
--     Se o default cair em outra organizacao, o dado nascido na tela de um
--     cliente aparece na tela de outro.
-- =========================================================================
do $$
declare org_do_default uuid;
begin
  perform pg_temp.atuar_como('e1240000-0000-4000-8000-0000000000a3');
  set local role authenticated;
  insert into public.companies (name) values ('Empresa sem org explicita (sdr)');
  select organization_id into org_do_default from public.companies
    where name = 'Empresa sem org explicita (sdr)' order by created_at desc limit 1;
  reset role;

  if org_do_default is distinct from 'e1241000-0000-4000-8000-000000000001'::uuid then
    raise exception
      'FALHOU C7: empresa criada sem organization_id explicita foi para % em vez da organizacao do usuario',
      coalesce(org_do_default::text, 'NULL');
  end if;
end $$;

rollback;
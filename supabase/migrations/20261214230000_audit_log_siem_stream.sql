-- ---------------------------------------------------------------------------
-- H10 -- stream de audit log para SIEM (docs/auditoria-planejado/02-gaps-enterprise.md:120).
--
-- Estado medido antes desta migration: o export existia (`export_audit_logs`,
-- NDJSON/JSON/CSV, com PII mascarada no servidor), a trilha era append-only e a
-- retencao tinha subido para 5 anos -- mas tudo era download manual. Nao havia
-- entrega continua: um SIEM (Splunk, Datadog, Sentinel, Elastic) nao tinha como
-- receber os eventos, e o requisito "export/stream para SIEM" ficava
-- permanentemente em aberto.
--
-- O que esta migration cria:
--   audit_log_streams ............ destinos por organizacao, com cursor
--   audit_log_stream_deliveries .. historico de cada entrega (janela, linhas,
--                                  status HTTP, erro, duracao)
--   audit_stream_save/delete ..... CRUD admin-only, segredo cifrado no banco
--   audit_stream_fetch ........... le as linhas depois do cursor (service only)
--   audit_stream_commit .......... avanca o cursor e registra a entrega
--
-- O envio HTTP fica na edge `audit-stream-runner`: a checagem de SSRF e a
-- assinatura HMAC pertencem ao runtime da edge, e as funcoes do banco nao devem
-- abrir conexao de saida para um destino escolhido pelo cliente.
--
-- Cursor por (created_at, id) -- a mesma chave de ordenacao que
-- `export_audit_logs` ja usa. Dois eventos gravados no mesmo instante nao se
-- perdem nem se repetem.
-- ---------------------------------------------------------------------------

create table if not exists public.audit_log_streams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  endpoint_url text not null,
  format text not null default 'ndjson',
  auth_header_name text not null default 'Authorization',
  auth_ciphertext text,
  auth_hint text,
  filters_actions text[] not null default '{}'::text[],
  filters_tables text[] not null default '{}'::text[],
  is_active boolean not null default true,
  cursor_created_at timestamptz,
  cursor_id uuid,
  last_delivered_at timestamptz,
  failure_count integer not null default 0,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint audit_log_streams_format_chk check (format in ('ndjson', 'cef', 'json')),
  constraint audit_log_streams_name_chk check (length(btrim(name)) > 0),
  constraint audit_log_streams_url_chk check (endpoint_url ~* '^https?://')
);

create index if not exists idx_audit_log_streams_org
  on public.audit_log_streams (organization_id, is_active);

create table if not exists public.audit_log_stream_deliveries (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.audit_log_streams(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  status text not null,
  row_count integer not null default 0,
  http_status integer,
  error text,
  duration_ms integer,
  window_from timestamptz,
  window_to timestamptz,
  created_at timestamptz not null default now(),
  constraint audit_log_stream_deliveries_status_chk
    check (status in ('sent', 'failed', 'empty', 'blocked'))
);

create index if not exists idx_audit_log_stream_deliveries_stream
  on public.audit_log_stream_deliveries (stream_id, created_at desc);

create index if not exists idx_audit_log_stream_deliveries_org
  on public.audit_log_stream_deliveries (organization_id, created_at desc);

alter table public.audit_log_streams enable row level security;
alter table public.audit_log_stream_deliveries enable row level security;

-- Leitura: so admin da organizacao. Escrita passa exclusivamente pelas RPCs
-- abaixo (SECURITY DEFINER), porque o segredo do destino nunca deve transitar
-- como coluna gravavel pelo navegador.
drop policy if exists "Admins view audit streams" on public.audit_log_streams;
create policy "Admins view audit streams" on public.audit_log_streams
  for select to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

drop policy if exists "Admins view audit stream deliveries" on public.audit_log_stream_deliveries;
create policy "Admins view audit stream deliveries" on public.audit_log_stream_deliveries
  for select to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

revoke all on public.audit_log_streams from anon, public;
revoke all on public.audit_log_stream_deliveries from anon, public;
grant select on public.audit_log_streams to authenticated;
grant select on public.audit_log_stream_deliveries to authenticated;
grant all on public.audit_log_streams to service_role;
grant all on public.audit_log_stream_deliveries to service_role;

comment on table public.audit_log_streams is
  'Destinos SIEM por organizacao: URL, formato e filtros do stream de audit log. Segredo cifrado, leitura so admin.';
comment on table public.audit_log_stream_deliveries is
  'Uma linha por entrega do stream (periodo enviado, quantidade, status HTTP e erro).';

-- ---------------------------------------------------------------------------
-- Passphrase do segredo do destino.
--
-- Ordem: `AUDIT_STREAM_SECRET_KEY` quando existir no vault; senao a
-- `SUPABASE_SERVICE_ROLE_KEY`, que ja esta provisionada em producao. A queda
-- para a chave ja existente e deliberada: a feature funciona de ponta a ponta
-- sem exigir configuracao manual previa, e continua cifrada em repouso.
-- ---------------------------------------------------------------------------
create or replace function public.audit_stream_passphrase()
returns text
language plpgsql
stable
security definer
set search_path = public, vault
as $$
declare
  v text;
begin
  select decrypted_secret into v
    from vault.decrypted_secrets
   where name = 'AUDIT_STREAM_SECRET_KEY'
   limit 1;
  if v is null or length(v) < 16 then
    select decrypted_secret into v
      from vault.decrypted_secrets
     where name = 'SUPABASE_SERVICE_ROLE_KEY'
     limit 1;
  end if;
  if v is null or length(v) < 16 then
    raise exception 'nenhum secret de cifra disponivel no vault (AUDIT_STREAM_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY)'
      using errcode = '55000';
  end if;
  return v;
end;
$$;

revoke all on function public.audit_stream_passphrase() from anon, public, authenticated;
grant execute on function public.audit_stream_passphrase() to service_role;

-- ---------------------------------------------------------------------------
-- CRUD do destino. `_auth_value` nulo preserva o segredo atual, para editar
-- nome/filtros sem redigitar a credencial.
-- ---------------------------------------------------------------------------
create or replace function public.audit_stream_save(
  _stream_id uuid,
  _name text,
  _endpoint_url text,
  _format text,
  _auth_header_name text,
  _auth_value text,
  _filters_actions text[],
  _filters_tables text[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_url text := btrim(coalesce(_endpoint_url, ''));
  v_name text := btrim(coalesce(_name, ''));
  v_format text := lower(btrim(coalesce(_format, 'ndjson')));
  v_header text := coalesce(nullif(btrim(coalesce(_auth_header_name, '')), ''), 'Authorization');
begin
  if v_name = '' then
    raise exception 'nome do stream e obrigatorio' using errcode = '22023';
  end if;
  if v_url !~* '^https?://' then
    raise exception 'endpoint precisa ser uma URL http(s)' using errcode = '22023';
  end if;
  -- http:// so para desenvolvimento local; qualquer destino real exige TLS,
  -- porque o corpo carrega dado de negocio auditado.
  if v_url !~* '^https://' and v_url !~* '^http://(localhost|127\.0\.0\.1)([:/]|$)' then
    raise exception 'endpoint precisa usar https (http apenas para localhost)' using errcode = '22023';
  end if;
  if v_format not in ('ndjson', 'cef', 'json') then
    raise exception 'formato invalido: %', v_format using errcode = '22023';
  end if;

  if _stream_id is null then
    v_org := public.default_org_for_current_user();
    if v_org is null then
      raise exception 'usuario sem organizacao' using errcode = '42501';
    end if;
    if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
      raise exception 'apenas admin cria stream de auditoria' using errcode = '42501';
    end if;
    insert into public.audit_log_streams (
      organization_id, name, endpoint_url, format, auth_header_name,
      auth_ciphertext, auth_hint, filters_actions, filters_tables, created_by
    ) values (
      v_org, v_name, v_url, v_format, v_header,
      case when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then null
           else encode(pgp_sym_encrypt(_auth_value, public.audit_stream_passphrase()), 'base64') end,
      case when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then null
           else right(_auth_value, 4) end,
      coalesce(_filters_actions, '{}'::text[]),
      coalesce(_filters_tables, '{}'::text[]),
      auth.uid()
    )
    returning id into _stream_id;
    return _stream_id;
  end if;

  select organization_id into v_org
    from public.audit_log_streams
   where id = _stream_id;
  if v_org is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
    raise exception 'apenas admin altera stream de auditoria' using errcode = '42501';
  end if;

  update public.audit_log_streams set
    name = v_name,
    endpoint_url = v_url,
    format = v_format,
    auth_header_name = v_header,
    auth_ciphertext = case
      when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then auth_ciphertext
      else encode(pgp_sym_encrypt(_auth_value, public.audit_stream_passphrase()), 'base64')
    end,
    auth_hint = case
      when coalesce(btrim(coalesce(_auth_value, '')), '') = '' then auth_hint
      else right(_auth_value, 4)
    end,
    filters_actions = coalesce(_filters_actions, '{}'::text[]),
    filters_tables = coalesce(_filters_tables, '{}'::text[]),
    updated_at = now()
  where id = _stream_id;

  return _stream_id;
end;
$$;

revoke all on function public.audit_stream_save(uuid, text, text, text, text, text, text[], text[]) from anon, public;
grant execute on function public.audit_stream_save(uuid, text, text, text, text, text, text[], text[]) to authenticated, service_role;

create or replace function public.audit_stream_set_active(_stream_id uuid, _active boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from public.audit_log_streams where id = _stream_id;
  if v_org is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
    raise exception 'apenas admin altera stream de auditoria' using errcode = '42501';
  end if;
  update public.audit_log_streams
     set is_active = coalesce(_active, false), updated_at = now()
   where id = _stream_id;
end;
$$;

revoke all on function public.audit_stream_set_active(uuid, boolean) from anon, public;
grant execute on function public.audit_stream_set_active(uuid, boolean) to authenticated, service_role;

create or replace function public.audit_stream_delete(_stream_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from public.audit_log_streams where id = _stream_id;
  if v_org is null then
    return;
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'admin'::public.app_role) then
    raise exception 'apenas admin remove stream de auditoria' using errcode = '42501';
  end if;
  delete from public.audit_log_streams where id = _stream_id;
end;
$$;

revoke all on function public.audit_stream_delete(uuid) from anon, public;
grant execute on function public.audit_stream_delete(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Leitura/commit do stream: exclusivo da edge (service_role).
-- As duas funcoes recusam qualquer chamada com JWT de usuario, para que um
-- membro da organizacao nao consiga drenar a trilha pelo navegador.
-- ---------------------------------------------------------------------------
create or replace function public.audit_stream_is_service()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  SELECT coalesce(auth.role(), '') = 'service_role'
      OR current_setting('request.jwt.claim.role', true) = 'service_role'
      OR session_user = 'postgres';
$$;

revoke all on function public.audit_stream_is_service() from anon, public, authenticated;
grant execute on function public.audit_stream_is_service() to service_role;

create or replace function public.audit_stream_fetch(
  _stream_id uuid,
  _limit int default 500
)
returns table (
  id uuid,
  organization_id uuid,
  actor_id uuid,
  action text,
  table_name text,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  metadata jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_stream public.audit_log_streams;
  v_lim int := least(greatest(coalesce(_limit, 500), 1), 2000);
begin
  if not public.audit_stream_is_service() then
    raise exception 'stream de auditoria e exclusivo de service_role' using errcode = '42501';
  end if;

  select * into v_stream from public.audit_log_streams where id = _stream_id;
  if v_stream.id is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;

  return query
  select a.id,
         a.organization_id,
         a.actor_id,
         a.action::text,
         a.table_name,
         a.record_id,
         public.pii_redact_jsonb(a.organization_id, a.old_data) as old_data,
         public.pii_redact_jsonb(a.organization_id, a.new_data) as new_data,
         public.pii_redact_jsonb(a.organization_id, a.metadata) as metadata,
         a.created_at
    from public.audit_logs a
   where a.organization_id = v_stream.organization_id
     and (cardinality(v_stream.filters_actions) = 0 or a.action::text = any(v_stream.filters_actions))
     and (cardinality(v_stream.filters_tables) = 0 or a.table_name = any(v_stream.filters_tables))
     and (
       v_stream.cursor_created_at is null
       or a.created_at > v_stream.cursor_created_at
       or (a.created_at = v_stream.cursor_created_at and (v_stream.cursor_id is null or a.id > v_stream.cursor_id))
     )
   order by a.created_at asc, a.id asc
   limit v_lim;
end;
$$;

revoke all on function public.audit_stream_fetch(uuid, int) from anon, public, authenticated;
grant execute on function public.audit_stream_fetch(uuid, int) to service_role;

create or replace function public.audit_stream_commit(
  _stream_id uuid,
  _status text,
  _row_count int,
  _http_status int,
  _error text,
  _duration_ms int,
  _window_from timestamptz,
  _window_to timestamptz,
  _last_created_at timestamptz,
  _last_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stream public.audit_log_streams;
  v_id uuid;
begin
  if not public.audit_stream_is_service() then
    raise exception 'stream de auditoria e exclusivo de service_role' using errcode = '42501';
  end if;
  if _status not in ('sent', 'failed', 'empty', 'blocked') then
    raise exception 'status invalido: %', _status using errcode = '22023';
  end if;

  select * into v_stream from public.audit_log_streams where id = _stream_id;
  if v_stream.id is null then
    raise exception 'stream inexistente' using errcode = 'P0002';
  end if;

  insert into public.audit_log_stream_deliveries (
    stream_id, organization_id, status, row_count, http_status, error, duration_ms,
    window_from, window_to
  ) values (
    _stream_id, v_stream.organization_id, _status, coalesce(_row_count, 0),
    _http_status, nullif(btrim(coalesce(_error, '')), ''), _duration_ms,
    _window_from, _window_to
  )
  returning id into v_id;

  -- O cursor so avanca quando a entrega foi confirmada. Falha ou bloqueio
  -- mantem o cursor parado: o proximo ciclo reenvia exatamente a mesma janela.
  if _status in ('sent', 'empty') and _last_created_at is not null then
    update public.audit_log_streams set
      cursor_created_at = _last_created_at,
      cursor_id = _last_id,
      last_delivered_at = case when _status = 'sent' then now() else last_delivered_at end,
      failure_count = case when _status = 'sent' then 0 else failure_count end,
      updated_at = now()
    where id = _stream_id;
  elsif _status in ('failed', 'blocked') then
    update public.audit_log_streams set
      failure_count = failure_count + 1,
      updated_at = now()
    where id = _stream_id;
  end if;

  return v_id;
end;
$$;

revoke all on function public.audit_stream_commit(uuid, text, int, int, text, int, timestamptz, timestamptz, timestamptz, uuid) from anon, public, authenticated;
grant execute on function public.audit_stream_commit(uuid, text, int, int, text, int, timestamptz, timestamptz, timestamptz, uuid) to service_role;
-- Segredo decifrado do destino. Exclusivo da edge: e o unico caminho que
-- devolve o token em texto claro, e a funcao recusa qualquer chamada com JWT de
-- usuario.
create or replace function public.audit_stream_secret(_stream_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_cifra text;
begin
  if not public.audit_stream_is_service() then
    raise exception 'segredo do stream e exclusivo de service_role' using errcode = '42501';
  end if;
  select auth_ciphertext into v_cifra
    from public.audit_log_streams
   where id = _stream_id;
  if v_cifra is null or v_cifra = '' then
    return null;
  end if;
  return pgp_sym_decrypt(decode(v_cifra, 'base64'), public.audit_stream_passphrase());
end;
$$;

revoke all on function public.audit_stream_secret(uuid) from anon, public, authenticated;
grant execute on function public.audit_stream_secret(uuid) to service_role;
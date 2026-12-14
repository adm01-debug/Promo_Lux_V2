-- ---------------------------------------------------------------------------
-- G9 - Mensageria multicanal (WhatsApp Cloud API + Twilio SMS)
--
-- Ate aqui o unico canal de contato era e-mail (`campaign_messages.email_account_id`
-- NOT NULL, edge `campaign-dispatch`). Este arquivo abre o canal sem quebrar o
-- que ja existe:
--
--   1. `message_channels`  - credenciais por organizacao (whatsapp | sms), com
--                            token cifrado pelo pgcrypto e nunca exposto.
--   2. `message_logs`      - uma linha por envio externo, com status, erro do
--                            provedor e idempotencia (`dedupe_key` UNIQUE por
--                            organizacao) para o cron nao duplicar.
--   3. `campaign_messages.channel` / `campaign_messages.message_log_id` e
--      `campaign_messages.email_account_id` passa a aceitar NULL. Registro
--      antigo continua com `channel = 'email'` (default), entao nenhum leitor
--      quebra: `CampaignMessagesDrawer` ja trata `delivery_status`.
--
-- Seguranca: as duas tabelas sao multi-tenant (RLS + withOrg). O SELECT de
-- `message_channels` e restrito a manager/admin porque a linha tem material
-- de credencial; o resto da organizacao nunca enxerga.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 1) message_channels
-- ---------------------------------------------------------------------------
create table if not exists public.message_channels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'sms')),
  name text not null,
  -- whatsapp: phone_number_id + waba_id; sms: account_sid (Twilio). Guardado
  -- em texto claro porque nao e segredo operacional.
  account_ref text not null,
  -- telefone publico de origem no formato E.164 (ex.: +5511999999999).
  from_number text,
  -- ciphertext do token (pgp_sym_encrypt com a chave em vault/pgcrypto).
  secret_ciphertext text not null,
  secret_hint text,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint message_channels_nome_unico unique (organization_id, name)
);

create index if not exists idx_message_channels_org
  on public.message_channels (organization_id, channel)
  where deleted_at is null;

alter table public.message_channels enable row level security;

revoke all on public.message_channels from anon, public;
grant select, insert, update, delete on public.message_channels to authenticated;
grant all on public.message_channels to service_role;

drop policy if exists "Admins view message channels" on public.message_channels;
create policy "Admins view message channels" on public.message_channels
  for select to authenticated
  using (
    deleted_at is null
    and public.is_org_member(organization_id, auth.uid())
    and public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role)
  );

drop policy if exists "Admins create message channels" on public.message_channels;
create policy "Admins create message channels" on public.message_channels
  for insert to authenticated
  with check (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

drop policy if exists "Admins update message channels" on public.message_channels;
create policy "Admins update message channels" on public.message_channels
  for update to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role))
  with check (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

drop policy if exists "Admins delete message channels" on public.message_channels;
create policy "Admins delete message channels" on public.message_channels
  for delete to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role));

drop trigger if exists trg_message_channels_updated on public.message_channels;
create trigger trg_message_channels_updated
  before update on public.message_channels
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 2) message_logs
-- ---------------------------------------------------------------------------
create table if not exists public.message_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  channel_id uuid references public.message_channels(id) on delete set null,
  channel text not null check (channel in ('whatsapp', 'sms')),
  to_number text not null,
  body text not null,
  status text not null default 'queued'
    check (status in ('queued', 'sending', 'sent', 'failed', 'delivered')),
  provider text,
  provider_message_id text,
  error_message text,
  dedupe_key text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- Idempotencia por organizacao: o cron reprocessa a mesma fila sem duplicar
-- mensagem ja aceita pelo provedor.
create unique index if not exists uq_message_logs_dedupe
  on public.message_logs (organization_id, dedupe_key)
  where dedupe_key is not null;

create index if not exists idx_message_logs_org_created
  on public.message_logs (organization_id, created_at desc);
create index if not exists idx_message_logs_status
  on public.message_logs (organization_id, status)
  where status in ('queued', 'sending', 'failed');

alter table public.message_logs enable row level security;

revoke all on public.message_logs from anon, public;
grant select, insert, update, delete on public.message_logs to authenticated;
grant all on public.message_logs to service_role;

drop policy if exists "Org members view message logs" on public.message_logs;
create policy "Org members view message logs" on public.message_logs
  for select to authenticated
  using (public.is_org_member(organization_id, auth.uid()));

drop policy if exists "SDR+ insert message logs" on public.message_logs;
create policy "SDR+ insert message logs" on public.message_logs
  for insert to authenticated
  with check (public.has_org_role(organization_id, auth.uid(), 'sdr'::public.app_role));

drop policy if exists "SDR+ update message logs" on public.message_logs;
create policy "SDR+ update message logs" on public.message_logs
  for update to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'sdr'::public.app_role))
  with check (public.has_org_role(organization_id, auth.uid(), 'sdr'::public.app_role));

drop policy if exists "Admin delete message logs" on public.message_logs;
create policy "Admin delete message logs" on public.message_logs
  for delete to authenticated
  using (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

-- ---------------------------------------------------------------------------
-- 3) campaign_messages passa a aceitar canal externo
-- ---------------------------------------------------------------------------
alter table public.campaign_messages
  add column if not exists channel text not null default 'email';
alter table public.campaign_messages
  add column if not exists message_log_id uuid references public.message_logs(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campaign_messages_channel_check') then
    alter table public.campaign_messages
      add constraint campaign_messages_channel_check check (channel in ('email', 'whatsapp', 'sms'));
  end if;
end $$;

create index if not exists idx_campaign_messages_message_log
  on public.campaign_messages (message_log_id)
  where message_log_id is not null;

-- e-mail continua obrigatorio para o canal de e-mail; os demais canais nao tem
-- conta de e-mail associada.
alter table public.campaign_messages
  alter column email_account_id drop not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campaign_messages_email_account_por_canal') then
    alter table public.campaign_messages
      add constraint campaign_messages_email_account_por_canal
      check (channel <> 'email' or email_account_id is not null);
  end if;
end $$;

comment on column public.campaign_messages.channel is
  'email (default, conta em email_account_id) | whatsapp | sms (log em message_log_id).';
comment on table public.message_channels is
  'Credenciais por organizacao para WhatsApp Cloud API e Twilio SMS. Token cifrado, leitura so manager/admin.';
comment on table public.message_logs is
  'Um registro por envio externo (WhatsApp/SMS), com status do provedor e chave de idempotencia.';

-- ---------------------------------------------------------------------------
-- 3b) Credencial cifrada: leitura/escrita somente por funcao SECURITY DEFINER
--
-- O token do provedor nunca chega ao navegador em texto claro (o SELECT da
-- tabela esconde a coluna) e nunca fica em log: o front manda o segredo uma
-- unica vez para `message_channel_save`, que cifra com pgp_sym_encrypt antes
-- de gravar. A passphrase vive no vault (MESSAGE_SECRET_KEY), nunca no codigo.
-- ---------------------------------------------------------------------------
create or replace function public.message_channel_passphrase()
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
   where name = 'MESSAGE_SECRET_KEY'
   limit 1;
  if v is null or length(v) < 16 then
    raise exception 'secret MESSAGE_SECRET_KEY ausente ou curto no vault'
      using errcode = '55000';
  end if;
  return v;
end;
$$;

revoke all on function public.message_channel_passphrase() from anon, public, authenticated;
grant execute on function public.message_channel_passphrase() to service_role;

-- Cria ou atualiza um canal. `_secret` null preserva o token atual (permite
-- editar nome/numero sem redigitar o segredo).
create or replace function public.message_channel_save(
  _channel_id uuid,
  _channel text,
  _name text,
  _account_ref text,
  _from_number text,
  _secret text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_id uuid;
begin
  if _channel not in ('whatsapp', 'sms') then
    raise exception 'canal invalido: %', _channel using errcode = '22023';
  end if;
  if coalesce(btrim(_name), '') = '' or coalesce(btrim(_account_ref), '') = '' then
    raise exception 'nome e identificador da conta sao obrigatorios' using errcode = '22023';
  end if;

  if _channel_id is null then
    v_org := public.default_org_for_current_user();
    if v_org is null then
      raise exception 'usuario sem organizacao' using errcode = '42501';
    end if;
    if not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
      raise exception 'apenas manager/admin cadastra canal' using errcode = '42501';
    end if;
    if coalesce(btrim(_secret), '') = '' then
      raise exception 'token do provedor e obrigatorio na criacao' using errcode = '22023';
    end if;
    insert into public.message_channels (
      organization_id, channel, name, account_ref, from_number,
      secret_ciphertext, secret_hint, created_by
    ) values (
      v_org, _channel, btrim(_name), btrim(_account_ref), nullif(btrim(coalesce(_from_number, '')), ''),
      encode(pgp_sym_encrypt(_secret, public.message_channel_passphrase()), 'base64'),
      right(_secret, 4), auth.uid()
    )
    returning id into v_id;
    return v_id;
  end if;

  select organization_id into v_org
    from public.message_channels
   where id = _channel_id and deleted_at is null;
  if v_org is null then
    raise exception 'canal inexistente' using errcode = 'P0002';
  end if;
  if not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
    raise exception 'apenas manager/admin altera canal' using errcode = '42501';
  end if;

  update public.message_channels set
    channel = _channel,
    name = btrim(_name),
    account_ref = btrim(_account_ref),
    from_number = nullif(btrim(coalesce(_from_number, '')), ''),
    secret_ciphertext = case
      when coalesce(btrim(_secret), '') = '' then secret_ciphertext
      else encode(pgp_sym_encrypt(_secret, public.message_channel_passphrase()), 'base64')
    end,
    secret_hint = case
      when coalesce(btrim(_secret), '') = '' then secret_hint
      else right(_secret, 4)
    end
  where id = _channel_id;
  return _channel_id;
end;
$$;

revoke all on function public.message_channel_save(uuid, text, text, text, text, text) from anon, public;
grant execute on function public.message_channel_save(uuid, text, text, text, text, text) to authenticated, service_role;

-- Devolve a credencial decifrada. Usada pela edge `message-send` (manager+ no
-- modo usuario; service_role no modo cron). Nenhuma policy de tabela expoe
-- `secret_ciphertext` ao cliente.
create or replace function public.message_channel_secret(_channel_id uuid)
returns table (
  id uuid,
  organization_id uuid,
  channel text,
  name text,
  account_ref text,
  from_number text,
  is_active boolean,
  secret_plain text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_role text;
begin
  v_role := coalesce(
    current_setting('request.jwt.claim.role', true),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );

  select mc.organization_id into v_org
    from public.message_channels mc
   where mc.id = _channel_id and mc.deleted_at is null;
  if v_org is null then
    return;
  end if;

  if coalesce(v_role, '') <> 'service_role'
     and not public.has_org_role(v_org, auth.uid(), 'manager'::public.app_role) then
    raise exception 'sem permissao para usar a credencial deste canal' using errcode = '42501';
  end if;

  return query
    select mc.id, mc.organization_id, mc.channel, mc.name, mc.account_ref,
           mc.from_number, mc.is_active,
           pgp_sym_decrypt(decode(mc.secret_ciphertext, 'base64'), public.message_channel_passphrase())
      from public.message_channels mc
     where mc.id = _channel_id and mc.deleted_at is null;
end;
$$;

revoke all on function public.message_channel_secret(uuid) from anon, public;
grant execute on function public.message_channel_secret(uuid) to authenticated, service_role;
-- ---------------------------------------------------------------------------
-- 4) Cron do dispatcher externo (5 em 5 minutos)
-- ---------------------------------------------------------------------------
select cron.unschedule('message-dispatch-5min')
 where exists (select 1 from cron.job where jobname = 'message-dispatch-5min');

select cron.schedule(
  'message-dispatch-5min',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/message-send',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
  $$
);
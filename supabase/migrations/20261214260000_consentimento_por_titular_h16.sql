-- Gap H16 — registro de consentimento por titular, granular por finalidade.
--
-- Antes: o opt-out de e-mail (`email_suppressions`) cobria UMA finalidade
-- (marketing por e-mail) e a base legal existia só na ROPA e em
-- `data_subject_requests.legal_basis`. Não havia como responder "este titular
-- consentiu com qual finalidade, quando, por qual base legal e com qual
-- evidência" — requisito do art. 8º da LGPD (consentimento demonstrável).
--
-- Modelo: `consent_records` é um LOG append-only (cada linha é um evento de
-- concessão ou revogação). O estado vigente de um titular por finalidade é o
-- evento mais recente — exposto na view `consentimento_atual`.
--
-- Regressão zero: ausência de registro NÃO bloqueia nada. Quem libera ou
-- bloqueia é `consentimento_permite`, que devolve true quando o titular nunca
-- teve evento registrado (cenário B2B de legítimo interesse, comportamento
-- atual) e false somente quando o evento mais recente é `revogado`.

-- ---------------------------------------------------------------------------
-- 1) Tabela
-- ---------------------------------------------------------------------------
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  subject_email text not null,
  finalidade text not null,
  status text not null,
  base_legal text not null,
  origem text not null,
  evidencia text,
  company_id uuid references public.companies(id) on delete set null,
  stakeholder_id uuid references public.stakeholders(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint consent_records_subject_nao_vazio check (length(btrim(subject_email)) > 2),
  constraint consent_records_status_check check (status in ('concedido', 'revogado')),
  constraint consent_records_base_legal_check check (
    base_legal in ('consentimento', 'legitimo_interesse', 'execucao_contrato', 'obrigacao_legal')
  ),
  constraint consent_records_origem_check check (
    origem in ('formulario', 'importacao', 'api', 'manual', 'descadastro', 'contrato')
  ),
  constraint consent_records_finalidade_check check (
    finalidade in (
      'marketing_email',
      'marketing_whatsapp',
      'marketing_sms',
      'enriquecimento',
      'analytics',
      'compartilhamento_terceiros'
    )
  )
);

comment on table public.consent_records is
  'Log append-only de consentimento por titular e finalidade (H16 / LGPD art. 8º). Estado vigente = evento mais recente; ver view consentimento_atual.';
comment on column public.consent_records.evidencia is
  'De onde veio o consentimento: URL do formulário, id da importação, texto aceito. É a prova exigida pelo art. 8º §1º.';

create index if not exists idx_consent_records_subject
  on public.consent_records (organization_id, lower(subject_email), finalidade, created_at desc);
create index if not exists idx_consent_records_empresa
  on public.consent_records (company_id, created_at desc)
  where company_id is not null;

-- ---------------------------------------------------------------------------
-- 2) Estado vigente por titular × finalidade
-- ---------------------------------------------------------------------------
create or replace view public.consentimento_atual
with (security_invoker = true) as
select distinct on (organization_id, lower(subject_email), finalidade)
  organization_id,
  lower(subject_email) as subject_email,
  finalidade,
  status,
  base_legal,
  origem,
  evidencia,
  company_id,
  stakeholder_id,
  created_at as decidido_em,
  created_by
from public.consent_records
order by organization_id, lower(subject_email), finalidade, created_at desc, id desc;

comment on view public.consentimento_atual is
  'Estado vigente do consentimento por titular × finalidade: a linha é o evento mais recente de consent_records. security_invoker respeita a RLS da tabela base.';

-- ---------------------------------------------------------------------------
-- 3) Regra de negócio consultável pelo envio
-- ---------------------------------------------------------------------------
create or replace function public.consentimento_permite(
  _org uuid,
  _email text,
  _finalidade text
)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  -- Sem nenhum evento registrado: não bloqueia (legítimo interesse B2B).
  -- Com evento: só o mais recente decide.
  select coalesce(
    (
      select r.status = 'concedido'
      from public.consent_records r
      where r.organization_id = _org
        and lower(r.subject_email) = lower(btrim(_email))
        and r.finalidade = _finalidade
      order by r.created_at desc, r.id desc
      limit 1
    ),
    true
  );
$$;

revoke all on function public.consentimento_permite(uuid, text, text) from public;
revoke all on function public.consentimento_permite(uuid, text, text) from anon;
grant execute on function public.consentimento_permite(uuid, text, text) to authenticated, service_role;

comment on function public.consentimento_permite(uuid, text, text) is
  'true quando o titular pode receber a finalidade: nunca registrado (default) ou último evento = concedido.';

-- ---------------------------------------------------------------------------
-- 4) RLS
-- ---------------------------------------------------------------------------
alter table public.consent_records enable row level security;

revoke all on public.consent_records from anon;
grant select, insert on public.consent_records to authenticated;
grant all on public.consent_records to service_role;

drop policy if exists "Members view consent records" on public.consent_records;
create policy "Members view consent records" on public.consent_records
  for select to authenticated
  using (public.is_org_member(organization_id, auth.uid()));

drop policy if exists "Managers record consent" on public.consent_records;
create policy "Managers record consent" on public.consent_records
  for insert to authenticated
  with check (
    public.has_org_role(organization_id, auth.uid(), 'manager'::public.app_role)
    and created_by = auth.uid()
  );

-- Append-only: sem policy de update/delete. Corrigir um registro é inserir o
-- evento seguinte (ex.: revogar depois de conceder por engano).
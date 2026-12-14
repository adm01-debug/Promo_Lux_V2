-- A3 (parte 2): hierarquia de papeis com `manager` e matriz padrao do gerente.
--
-- Hierarquia: viewer < sdr < manager < admin.
--   manager = opera o negocio por completo (inclusive excluir dados de negocio),
--             mas nao administra workspace (membros, convites, integracoes).
--
-- Tudo aqui e CREATE OR REPLACE porque as versoes anteriores ja estao em
-- producao; o objetivo e so acrescentar o degrau `manager`, sem mudar o que
-- admin/sdr/viewer ja podiam fazer.

-- 1. Hierarquia em has_org_role -------------------------------------------------
create or replace function public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)
returns boolean
language sql
stable security definer
set search_path to 'public'
as $function$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS(
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = _org_id AND m.user_id = _user_id
        AND ((_min_role = 'viewer'::app_role) OR
             (_min_role = 'sdr'::app_role AND m.role IN ('sdr','manager','admin')) OR
             (_min_role = 'manager'::app_role AND m.role IN ('manager','admin')) OR
             (_min_role = 'admin'::app_role AND m.role = 'admin'))
    );
$function$;

-- 2. Matriz padrao passa a semear `manager` ------------------------------------
create or replace function public.default_role_permissions()
returns table (
  resource text, role public.app_role,
  can_view boolean, can_create boolean, can_update boolean, can_delete boolean, can_manage boolean
)
language sql
immutable
set search_path to 'pg_catalog'
as $function$
  values
    ('companies',    'admin'::public.app_role, true,  true,  true,  true,  true),
    ('companies',    'manager',                true,  true,  true,  true,  false),
    ('companies',    'sdr',                    true,  true,  true,  false, false),
    ('companies',    'viewer',                 true,  false, false, false, false),
    ('stakeholders', 'admin',                  true,  true,  true,  true,  true),
    ('stakeholders', 'manager',                true,  true,  true,  true,  false),
    ('stakeholders', 'sdr',                    true,  true,  true,  false, false),
    ('stakeholders', 'viewer',                 true,  false, false, false, false),
    ('deals',        'admin',                  true,  true,  true,  true,  true),
    ('deals',        'manager',                true,  true,  true,  true,  false),
    ('deals',        'sdr',                    true,  true,  true,  false, false),
    ('deals',        'viewer',                 true,  false, false, false, false),
    ('campaigns',    'admin',                  true,  true,  true,  true,  true),
    ('campaigns',    'manager',                true,  true,  true,  true,  false),
    ('campaigns',    'sdr',                    true,  true,  true,  false, false),
    ('campaigns',    'viewer',                 true,  false, false, false, false),
    ('workflows',    'admin',                  true,  true,  true,  true,  true),
    ('workflows',    'manager',                true,  true,  true,  true,  false),
    ('workflows',    'sdr',                    true,  true,  true,  false, false),
    ('workflows',    'viewer',                 true,  false, false, false, false),
    ('scrape_jobs',  'admin',                  true,  true,  true,  true,  true),
    ('scrape_jobs',  'manager',                true,  true,  true,  true,  false),
    ('scrape_jobs',  'sdr',                    true,  true,  true,  false, false),
    ('scrape_jobs',  'viewer',                 true,  false, false, false, false),
    ('integrations', 'admin',                  true,  true,  true,  true,  true),
    ('integrations', 'manager',                false, false, false, false, false),
    ('integrations', 'sdr',                    false, false, false, false, false),
    ('integrations', 'viewer',                 false, false, false, false, false),
    ('members',      'admin',                  true,  true,  true,  true,  true),
    ('members',      'manager',                true,  false, false, false, false),
    ('members',      'sdr',                    true,  false, false, false, false),
    ('members',      'viewer',                 true,  false, false, false, false),
    ('invites',      'admin',                  true,  true,  true,  true,  true),
    ('invites',      'manager',                true,  false, false, false, false),
    ('invites',      'sdr',                    true,  false, false, false, false),
    ('invites',      'viewer',                 true,  false, false, false, false),
    ('audit_logs',   'admin',                  true,  false, false, false, true),
    ('audit_logs',   'manager',                true,  false, false, false, false),
    ('audit_logs',   'sdr',                    false, false, false, false, false),
    ('audit_logs',   'viewer',                 false, false, false, false, false);
$function$;

-- 3. Semeia as organizacoes existentes -----------------------------------------
-- Nao sobrescreve linha ja editada pelo admin (do nothing).
insert into public.role_permissions
  (organization_id, role, resource, can_view, can_create, can_update, can_delete, can_manage)
select o.id, d.role, d.resource, d.can_view, d.can_create, d.can_update, d.can_delete, d.can_manage
from public.organizations o
cross join public.default_role_permissions() d
on conflict (organization_id, role, resource) do nothing;

-- 4. Fallback de can_access quando a org nao tem linha na matriz ----------------
-- Mantem o comportamento anterior para os tres papeis antigos; `manager` cai no
-- mesmo fallback do sdr. A diferenca real do gerente vem da matriz semeada.
create or replace function public.can_access(
  _org_id uuid,
  _user_id uuid,
  _resource text,
  _action text default 'view'
)
returns boolean
language plpgsql
stable security definer
set search_path to 'public'
as $function$
declare
  v_role public.app_role;
  v_perm public.role_permissions;
begin
  if _user_id is null then
    return false;
  end if;

  select om.role into v_role
  from public.organization_members om
  where om.organization_id = _org_id
    and om.user_id = _user_id
    and om.deleted_at is null
  limit 1;

  if v_role is null then
    return false;
  end if;

  select * into v_perm
  from public.role_permissions rp
  where rp.organization_id = _org_id
    and rp.role = v_role
    and rp.resource = _resource
  limit 1;

  if found then
    return case _action
      when 'view'   then v_perm.can_view
      when 'create' then v_perm.can_create
      when 'update' then v_perm.can_update
      when 'delete' then v_perm.can_delete
      when 'manage' then v_perm.can_manage
      else false
    end;
  end if;

  return case v_role
    when 'admin'   then true
    when 'manager' then _action in ('view','create','update')
    when 'sdr'     then _action in ('view','create','update')
    when 'viewer'  then _action = 'view'
    else false
  end;
end;
$function$;

comment on type public.app_role is
  'Papel do usuario na organizacao. Hierarquia: viewer < sdr < manager < admin.';
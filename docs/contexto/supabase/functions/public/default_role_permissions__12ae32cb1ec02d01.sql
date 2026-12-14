CREATE OR REPLACE FUNCTION public.default_role_permissions()
 RETURNS TABLE(resource text, role app_role, can_view boolean, can_create boolean, can_update boolean, can_delete boolean, can_manage boolean)
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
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
$function$

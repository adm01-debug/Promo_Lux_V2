-- Desfazer das 11 migrations da E936 (resgate das PRs 867/868/869/898): E011, E014, E018, E034,
-- E021, E022, E132, E145, E148, E169 e E177.
--
-- Baseado no rascunho automatico do conferir-entrega.py. O laudo apontou 3 pontos que o rascunho nao
-- devolvia, completados aqui:
--   1. as 5 colunas organization_id que a E022 fixou como NOT NULL (bulk_imports, deal_predictions,
--      job_exports, lead_scores, scheduled_reports) voltam a aceitar nulo;
--   2. a restricao notifications_type_check volta com a lista original de tipos;
--   3. as 2 visoes que o rascunho marcou como "conferir" ja vem recriadas no corpo (v_extensions_audit,
--      v_sec_definer_anon_grants).
--
-- As 5 colunas: as tabelas ja tinham organization_id antes da E022 (a E021 so preencheu); a E022 so
-- trocou a coluna para NOT NULL. O desfazer devolve o estado anterior, que e nulo permitido.
\set ON_ERROR_STOP on
BEGIN;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.api_latency_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.api_latency_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.api_latency_alert_settings;
DROP POLICY IF EXISTS "Matriz permite apagar automation_steps" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite atualizar automation_steps" ON public.automation_steps;
DROP POLICY IF EXISTS "Matriz permite inserir automation_steps" ON public.automation_steps;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.circuit_breaker_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.circuit_breaker_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.circuit_breaker_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.consent_records;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.consent_records;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.consent_records;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.data_subject_requests;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.data_subject_requests;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.data_subject_requests;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.deal_stages;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.deal_stages;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.deal_stages;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.dlq_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.dlq_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.dlq_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.email_accounts;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.email_accounts;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.email_accounts;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.enrichment_provider_pricing;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.enrichment_provider_pricing;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.enrichment_provider_pricing;
DROP POLICY IF EXISTS "Matriz permite apagar instagram_scrape_queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite atualizar instagram_scrape_queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "Matriz permite inserir instagram_scrape_queue" ON public.instagram_scrape_queue;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.lead_score_models;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.lead_score_models;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.lead_score_models;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.message_channels;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.message_channels;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.message_channels;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.oauth_sandbox_snapshots;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.oauth_sandbox_snapshots;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.oauth_sandbox_snapshots;
DROP POLICY IF EXISTS "admins delete integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins insert integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins update integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins view integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.org_proxies;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.org_proxies;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.org_proxies;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.org_scrape_rate_limits;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.org_scrape_rate_limits;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.org_scrape_rate_limits;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.org_violation_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.org_violation_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.org_violation_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.partition_advisories;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.partition_advisories;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.partition_advisories;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.partition_policies;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.partition_policies;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.partition_policies;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.pii_redaction_rules;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.pii_redaction_rules;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.pii_redaction_rules;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.queue_sla_defaults;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.queue_sla_defaults;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.queue_sla_defaults;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.reaper_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.reaper_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.reaper_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.sla_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.sla_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.sla_alert_settings;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.team_members;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.team_members;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.team_members;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.teams;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.teams;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.teams;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.warmup_profiles;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.warmup_profiles;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.warmup_profiles;
DROP POLICY IF EXISTS "mfa_admin_delete" ON public.webhook_deliveries;
DROP POLICY IF EXISTS "mfa_admin_insert" ON public.webhook_deliveries;
DROP POLICY IF EXISTS "mfa_admin_update" ON public.webhook_deliveries;
CREATE OR REPLACE FUNCTION public.admin_apagar_novidade(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.changelog_entries WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'novidade inexistente' USING ERRCODE = 'P0002';
  END IF;

  RETURN jsonb_build_object('id', p_id, 'deleted', true);
END;
$function$;
CREATE OR REPLACE FUNCTION public.admin_conceder_papel_global(p_user_id uuid, p_role public.app_role)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'usuario inexistente' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  SELECT p_user_id, p_role
   WHERE NOT EXISTS (
     SELECT 1 FROM public.user_roles WHERE user_id = p_user_id AND role = p_role
   );

  RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role::text, 'granted', true);
END;
$function$;
CREATE OR REPLACE FUNCTION public.admin_revogar_papel_global(p_user_id uuid, p_role public.app_role)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _admins integer;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;

  IF p_role = 'admin'::public.app_role THEN
    IF p_user_id = _uid THEN
      RAISE EXCEPTION 'nao e possivel revogar o proprio papel de administrador'
        USING ERRCODE = '42501';
    END IF;
    -- A trava só vale quando o alvo é de fato administrador: revogar `admin` de
    -- quem não tem o papel é inócuo e não deve virar erro de "ficaria sem
    -- administrador".
    IF EXISTS (
      SELECT 1 FROM public.user_roles
       WHERE user_id = p_user_id AND role = 'admin'::public.app_role
    ) THEN
      SELECT count(*) INTO _admins FROM public.user_roles WHERE role = 'admin'::public.app_role;
      IF _admins <= 1 THEN
        RAISE EXCEPTION 'a plataforma ficaria sem administrador' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  DELETE FROM public.user_roles WHERE user_id = p_user_id AND role = p_role;

  RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role::text, 'granted', false);
END;
$function$;
CREATE OR REPLACE FUNCTION public.admin_salvar_novidade(
  p_slug text,
  p_title text,
  p_body text DEFAULT '',
  p_category text DEFAULT 'feature',
  p_version text DEFAULT NULL,
  p_published_at timestamptz DEFAULT NULL
)
RETURNS public.changelog_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _linha public.changelog_entries%ROWTYPE;
  _slug text := nullif(btrim(coalesce(p_slug, '')), '');
  _title text := nullif(btrim(coalesce(p_title, '')), '');
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da plataforma' USING ERRCODE = '42501';
  END IF;
  IF _slug IS NULL OR _title IS NULL THEN
    RAISE EXCEPTION 'slug e titulo sao obrigatorios' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.changelog_entries (slug, title, body, category, version, published_at)
  VALUES (
    _slug,
    _title,
    coalesce(p_body, ''),
    coalesce(nullif(btrim(coalesce(p_category, '')), ''), 'feature'),
    nullif(btrim(coalesce(p_version, '')), ''),
    coalesce(p_published_at, now())
  )
  ON CONFLICT (slug) DO UPDATE
    SET title = excluded.title,
        body = excluded.body,
        category = excluded.category,
        version = excluded.version,
        published_at = excluded.published_at
  RETURNING * INTO _linha;

  RETURN _linha;
END;
$function$;
CREATE OR REPLACE FUNCTION public.apply_retry_advisory(_advisory_id uuid)
 RETURNS org_retry_policies
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  prev public.org_retry_policies%ROWTYPE;
  result public.org_retry_policies%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;

  IF adv.applied_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already applied' USING ERRCODE = '55000';
  END IF;
  IF adv.dismissed_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory dismissed' USING ERRCODE = '55000';
  END IF;

  IF adv.organization_id IS NULL THEN
    IF NOT public.has_role(uid, 'admin'::app_role) THEN
      RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
    END IF;
    UPDATE public.retry_policy_advisories
       SET applied_at = now(), applied_by = uid, applied_scope = 'global'
     WHERE id = adv.id;
    RETURN NULL;
  END IF;

  IF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO prev FROM public.org_retry_policies WHERE organization_id = adv.organization_id;

  UPDATE public.retry_policy_advisories
     SET applied_at = now(),
         applied_by = uid,
         applied_scope = 'org',
         previous_policy = COALESCE(prev.policy, adv.current_policy)
   WHERE id = adv.id;

  INSERT INTO public.org_retry_policies (organization_id, policy, source_advisory_id, updated_at, updated_by)
  VALUES (adv.organization_id, adv.candidate_policy, adv.id, now(), uid)
  ON CONFLICT (organization_id) DO UPDATE
    SET policy = EXCLUDED.policy,
        source_advisory_id = EXCLUDED.source_advisory_id,
        updated_at = now(),
        updated_by = uid
  RETURNING * INTO result;

  RETURN result;
END;
$function$;
CREATE OR REPLACE FUNCTION public.apply_sla_recommendation(p_queue_kind text, p_hours integer DEFAULT 168)
 RETURNS queue_sla_defaults
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_rec record; v_row public.queue_sla_defaults;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin'::app_role) THEN RAISE EXCEPTION 'forbidden: admin role required'; END IF;
  IF p_queue_kind NOT IN ('scrape','web','instagram') THEN RAISE EXCEPTION 'invalid queue_kind: %', p_queue_kind; END IF;
  SELECT * INTO v_rec FROM public.sla_recommendations(GREATEST(1,LEAST(720,COALESCE(p_hours,168)))) WHERE queue_kind=p_queue_kind;
  IF v_rec IS NULL OR v_rec.recommended_sla_seconds IS NULL THEN RAISE EXCEPTION 'no recommendation available for queue %', p_queue_kind; END IF;
  IF v_rec.verdict='insufficient_data' THEN RAISE EXCEPTION 'insufficient sample for queue %', p_queue_kind; END IF;
  INSERT INTO public.queue_sla_defaults (queue_kind,sla_seconds,source,last_applied_at) VALUES (p_queue_kind,v_rec.recommended_sla_seconds,'recommendation',now()) ON CONFLICT (queue_kind) DO UPDATE SET sla_seconds=EXCLUDED.sla_seconds,source='recommendation',last_applied_at=now() RETURNING * INTO v_row;
  RETURN v_row;
END;
$function$;
CREATE OR REPLACE FUNCTION public.archive_cron_http_results()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_linhas integer := 0;
  v_falha  record;
  v_org    uuid;
  v_admin  uuid;
begin
  if to_regclass('net._http_response') is null then
    raise notice 'pg_net ausente: nada a arquivar';
    return 0;
  end if;

  -- GUARD: cron.job_run_details nao tem indice em start_time e nao pode
  -- receber indice (schema do pg_cron). Nao reescreva esta juncao como
  -- correlacao por linha: volta a custar ~26 s por execucao.
  with resp as materialized (
    select r.id, r.created
    from net._http_response r
    where r.created > now() - interval '60 minutes'
  ),
  janela as (
    select min(created) - interval '10 seconds' as de,
           max(created) + interval '2 seconds'  as ate
    from resp
  ),
  runs as materialized (
    select x.jobid, x.start_time, j.jobname
    from cron.job_run_details x
    join cron.job j on j.jobid = x.jobid
    cross join janela w
    where x.start_time between w.de and w.ate
  )
  insert into public.cron_http_archive
    (response_id, jobid, jobname, status_code, timed_out, error_msg, response_created)
  select
    r.id,
    d.jobid,
    d.jobname,
    r.status_code,
    coalesce(r.timed_out, false),
    r.error_msg,
    r.created
  from net._http_response r
  left join lateral (
    select x.jobid, x.jobname
    from runs x
    where x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'
    order by abs(extract(epoch from (x.start_time - r.created)))
    limit 1
  ) d on true
  where r.created > now() - interval '60 minutes'
  on conflict (response_id) do nothing;

  get diagnostics v_linhas = row_count;

  delete from public.cron_http_archive
  where response_created < now() - interval '7 days';

  for v_falha in
    select a.jobname,
           count(*)              as chamadas,
           max(a.status_code)    as pior_status,
           bool_or(a.timed_out)  as teve_timeout
    from public.cron_http_archive a
    where a.response_created > now() - interval '15 minutes'
      and (a.status_code >= 500 or a.timed_out)
    group by a.jobname
  loop
    if exists (
      select 1
      from public.notifications n
      where n.metadata->>'kind' = 'cron_http_error'
        and coalesce(n.metadata->>'jobname', '') = coalesce(v_falha.jobname, '')
        and n.created_at > now() - interval '1 hour'
    ) then
      continue;
    end if;

    for v_org in
      select organization_id from public.api_latency_alert_settings where enabled
    loop
      for v_admin in
        select user_id from public.organization_members
        where organization_id = v_org and role = 'admin'
      loop
        insert into public.notifications (user_id, organization_id, type, title, message, metadata)
        values (
          v_admin,
          v_org,
          'system',
          'Edge function agendada falhando',
          format(
            '%s: %s chamada(s) com %s nos ultimos 15 min.',
            coalesce(v_falha.jobname, 'job sem correlacao de horario'),
            v_falha.chamadas,
            case when v_falha.teve_timeout then 'timeout' else 'HTTP ' || coalesce(v_falha.pior_status::text, '?') end
          ),
          jsonb_build_object(
            'kind', 'cron_http_error',
            'jobname', v_falha.jobname,
            'status_code', v_falha.pior_status,
            'timed_out', v_falha.teve_timeout,
            'calls', v_falha.chamadas
          )
        );
      end loop;
    end loop;
  end loop;

  return v_linhas;
end
$function$;
CREATE OR REPLACE FUNCTION public.audit_stream_delete(_stream_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.audit_stream_save(_stream_id uuid, _name text, _endpoint_url text, _format text, _auth_header_name text, _auth_value text, _filters_actions text[], _filters_tables text[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.chamar_edge(nome text, corpo jsonb DEFAULT '{}'::jsonb, cabecalhos jsonb DEFAULT NULL::jsonb, timeout_milliseconds integer DEFAULT 5000, metodo text DEFAULT 'POST'::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_base text;
  v_url  text;
  v_cabecalhos jsonb := cabecalhos;
begin
  select rtrim(decrypted_secret, '/') into v_base
    from vault.decrypted_secrets where name = 'SUPABASE_URL';
  if coalesce(v_base, '') = '' then
    return null;
  end if;
  v_url := v_base || '/functions/v1/' || nome;

  if v_cabecalhos is null then
    v_cabecalhos := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
    );
  end if;

  if metodo = 'GET' then
    return net.http_get(url := v_url, headers := v_cabecalhos, timeout_milliseconds := timeout_milliseconds);
  end if;
  return net.http_post(url := v_url, body := corpo, headers := v_cabecalhos, timeout_milliseconds := timeout_milliseconds);
end
$function$;
CREATE OR REPLACE FUNCTION public.create_dsar_request(_org_id uuid, _request_type text, _subject_email text, _subject_name text DEFAULT NULL::text, _subject_user_id uuid DEFAULT NULL::uuid, _legal_basis text DEFAULT NULL::text, _notes text DEFAULT NULL::text, _subject_handles text[] DEFAULT NULL::text[], _subject_urls text[] DEFAULT NULL::text[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode registrar pedido de titular' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.data_subject_requests (
    organization_id, request_type, subject_email, subject_name,
    subject_user_id, legal_basis, notes, due_at, subject_handles, subject_urls
  ) VALUES (
    _org_id, _request_type, lower(btrim(_subject_email)), _subject_name,
    _subject_user_id, _legal_basis, _notes, now() + interval '30 days',
    _subject_handles, _subject_urls
  )
  RETURNING id INTO _id;

  RETURN _id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.dismiss_retry_advisory(_advisory_id uuid)
 RETURNS retry_policy_advisories
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  result public.retry_policy_advisories%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;

  IF adv.dismissed_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already dismissed' USING ERRCODE = '55000';
  END IF;
  IF adv.applied_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already applied' USING ERRCODE = '55000';
  END IF;

  IF adv.organization_id IS NULL THEN
    IF NOT public.has_role(uid, 'admin'::app_role) THEN
      RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
    END IF;
  ELSIF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  UPDATE public.retry_policy_advisories
     SET dismissed_at = now()
   WHERE id = adv.id
  RETURNING * INTO result;

  RETURN result;
END;
$function$;
CREATE OR REPLACE FUNCTION public.evaluate_partition_policies()
 RETURNS TABLE(table_name text, live_rows bigint, total_bytes bigint, breached boolean, advisory_created boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_pol public.partition_policies; v_rows bigint; v_bytes bigint;
  v_breach boolean; v_recent timestamptz; v_created boolean; v_reco text; v_admin uuid;
BEGIN
  -- Camada 2 da 20261206120000: guard centralizado no lugar do padrao fragil.
  PERFORM public.assert_service_or_platform_admin();
  FOR v_pol IN SELECT * FROM public.partition_policies WHERE enabled = true LOOP
    IF to_regclass('public.' || v_pol.table_name) IS NULL THEN CONTINUE; END IF;
    SELECT COALESCE(s.n_live_tup, 0) INTO v_rows FROM pg_stat_user_tables s WHERE s.schemaname = 'public' AND s.relname = v_pol.table_name;
    v_rows := COALESCE(v_rows, 0); v_bytes := pg_total_relation_size(('public.' || v_pol.table_name)::regclass);
    v_breach := (v_rows >= v_pol.threshold_rows) OR (v_bytes >= v_pol.threshold_bytes); v_created := false;
    IF v_breach THEN
      SELECT max(a.created_at) INTO v_recent FROM public.partition_advisories a WHERE a.table_name = v_pol.table_name;
      IF v_recent IS NULL OR v_recent < now() - make_interval(hours => v_pol.cooldown_hours) THEN
        INSERT INTO public.partition_advisories (policy_id, table_name, live_rows, total_bytes, threshold_rows, threshold_bytes, breached_rows, breached_bytes, recommendation)
        VALUES (v_pol.id, v_pol.table_name, v_rows, v_bytes, v_pol.threshold_rows, v_pol.threshold_bytes, v_rows >= v_pol.threshold_rows, v_bytes >= v_pol.threshold_bytes, format('Tabela "%s" atingiu %s linhas.', v_pol.table_name, v_rows));
        -- A-032: sem organization_id o INSERT quebra no cron (NOT NULL + default
        -- que depende de usuario logado) e o aviso de particionamento some.
        FOR v_admin IN
          SELECT ur.user_id, public.organizacao_para_aviso(ur.user_id) AS organization_id
          FROM public.user_roles ur WHERE ur.role = 'admin'
        LOOP
          CONTINUE WHEN v_admin.organization_id IS NULL;
          INSERT INTO public.notifications (user_id, organization_id, type, title, message, metadata)
          VALUES (v_admin.user_id, v_admin.organization_id, 'system', 'Particionamento recomendado', format('Tabela "%s" ultrapassou o limite.', v_pol.table_name), jsonb_build_object('table', v_pol.table_name, 'live_rows', v_rows, 'total_bytes', v_bytes));
        END LOOP;
        v_created := true;
      END IF;
    END IF;
    table_name := v_pol.table_name; live_rows := v_rows; total_bytes := v_bytes; breached := v_breach; advisory_created := v_created; RETURN NEXT;
  END LOOP;
END;
$function$;
CREATE OR REPLACE FUNCTION public.excluir_workspace(p_org uuid, p_confirmacao text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_org public.organizations%rowtype;
  v_audit jsonb;
  v_total integer;
  v_membros integer;
begin
  if v_uid is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  select * into v_org from public.organizations where id = p_org;
  if not found then
    raise exception 'workspace nao encontrado' using errcode = '22023';
  end if;

  if v_org.owner_id is distinct from v_uid then
    raise exception 'somente o dono do workspace pode excluir' using errcode = '42501';
  end if;

  -- Confirmacao digitada: o nome exato do workspace.
  if coalesce(btrim(p_confirmacao), '') <> v_org.name then
    raise exception 'para excluir, digite o nome exato do workspace' using errcode = '22023';
  end if;

  -- Interruptor de expurgo. Em cascata o `DELETE` de `organizations` dispara
  -- gatilhos que reescrevem dados: `trg_wh_*` insere em `webhook_deliveries`,
  -- `trg_deal_ciclo_de_vida` recalcula a empresa, `propaga_soft_delete` marca
  -- contatos, `trg_companies_reuniao_campanha` abre campanha -- tudo em cima de
  -- linhas que estao indo embora, e as que ainda existem violam a FK. Todas as
  -- funcoes abaixo aceitam este GUC de transacao como saida antecipada.
  perform set_config('lux.exclusao_de_workspace', 'on', true);
  perform set_config('lux.audit_logs_purge', 'on', true);

  -- Auditoria: arquiva antes de expurgar. `audit_logs` e append-only
  -- (`audit_logs_append_only()`), por isso o corpo e copiado aqui e o expurgo
  -- so passa com o GUC que `prune_audit_logs()` tambem usa.
  select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at), '[]'::jsonb), count(*)
    into v_audit, v_total
    from public.audit_logs a
   where a.organization_id = p_org;

  select count(*) into v_membros
    from public.organization_members m
   where m.organization_id = p_org;


  insert into public.organizations_deleted_audit (
    organization_id, organization_name, organization_slug, owner_id,
    audit_logs, total_audit_logs, deleted_by
  ) values (
    v_org.id, v_org.name, v_org.slug, v_org.owner_id,
    v_audit, v_total, v_uid
  );

  delete from public.audit_logs where organization_id = p_org;

  -- Conteudo de negocio: vai para a lixeira antes, porque e o que o produto
  -- oferece para restaurar/expurgar (purge_soft_deleted) e o que mais depende
  -- das linhas que estao sendo apagadas. So o que ainda nao estava na lixeira.
  -- A lixeira (`enforce_soft_delete_admin_only`) ja sabe que a exclusao do
  -- workspace e do dono: o GUC e a saida antecipada dela nesta migration.
  update public.companies    set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.deals        set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.campaigns    set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.workflows    set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.stakeholders set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.email_accounts set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.api_keys     set deleted_at = now() where organization_id = p_org and deleted_at is null;
  update public.webhooks     set deleted_at = now() where organization_id = p_org and deleted_at is null;

  -- Perfil dos membros que so existiam neste workspace (dado pessoal sem uso
  -- depois da exclusao; o mesmo tratamento de erase_subject_data).
  delete from public.profiles p
   where p.id in (
           select m.user_id from public.organization_members m
            where m.organization_id = p_org
         )
     and not exists (
           select 1 from public.organization_members m2
            where m2.user_id = p.id and m2.organization_id <> p_org
         );

  -- Restricao sem cascata que sobra. Ordem = ordem de dependencia real do
  -- schema (cada tabela sai antes das que ela referencia); todo o resto dos
  -- filhos e `ON DELETE CASCADE`. `client_error_reports` e `ON DELETE SET NULL`
  -- e fica orfao sem serventia: relato de erro do cliente daquele workspace.
  delete from public.companies     c where c.organization_id = p_org;
  delete from public.deals         d where d.organization_id = p_org;
  delete from public.deal_stages   s where s.organization_id = p_org;
  delete from public.deal_lost_reasons r where r.organization_id = p_org;
  delete from public.stakeholders  s where s.organization_id = p_org;
  delete from public.campaigns     c where c.organization_id = p_org;
  delete from public.workflows     w where w.organization_id = p_org;
  delete from public.email_accounts e where e.organization_id = p_org;
  delete from public.api_keys      k where k.organization_id = p_org;
  delete from public.webhooks      h where h.organization_id = p_org;
  delete from public.ipc_config    i where i.organization_id = p_org;
  delete from public.lusha_contacts l where l.organization_id = p_org;
  delete from public.feature_flags f where f.organization_id = p_org;
  delete from public.client_error_reports r where r.organization_id = p_org;

  -- Exclusao do workspace e, por definicao, exclusao em massa legitima
  -- (`authenticated` nao tem DELETE direto nestas tabelas). O caminho
  -- suportado pela lixeira (`lixeira_excluir_definitivo`) passa pelo mesmo
  -- guarda, entao liberar sozinho o dono aqui mantem a regra de uma excecao.
  perform set_config('lux.exclusao_em_massa', 'on', true);
  -- O GUC de purga fica ligado ate o fim da transacao: a cascata apaga as
  -- tabelas filhas, e o gatilho de auditoria de cada uma grava um evento que
  -- referencia o organization_id que esta indo embora -- o que violaria a FK.
  -- Aqui nao ha o que auditar: o workspace inteiro saiu, e a trilha dele esta
  -- arquivada em organizations_deleted_audit.
  perform set_config('lux.audit_logs_purge', 'on', true);

  delete from public.organizations o where o.id = p_org;

  return jsonb_build_object(
    'organizacao', v_org.id,
    'nome', v_org.name,
    'membros', v_membros,
    'audit_logs_arquivados', v_total
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.export_audit_logs(_org_id uuid, _from timestamp with time zone DEFAULT NULL::timestamp with time zone, _to timestamp with time zone DEFAULT NULL::timestamp with time zone, _action text DEFAULT NULL::text, _table_name text DEFAULT NULL::text, _actor_id uuid DEFAULT NULL::uuid, _after_created_at timestamp with time zone DEFAULT NULL::timestamp with time zone, _after_id uuid DEFAULT NULL::uuid, _limit integer DEFAULT 1000)
 RETURNS TABLE(id uuid, organization_id uuid, actor_id uuid, action text, table_name text, record_id uuid, old_data jsonb, new_data jsonb, metadata jsonb, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _lim int := LEAST(GREATEST(COALESCE(_limit, 1000), 1), 5000);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode exportar audit log' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT a.id,
         a.organization_id,
         a.actor_id,
         a.action::text,
         a.table_name,
         a.record_id,
         public.pii_redact_jsonb(_org_id, a.old_data) AS old_data,
         public.pii_redact_jsonb(_org_id, a.new_data) AS new_data,
         public.pii_redact_jsonb(_org_id, a.metadata) AS metadata,
         a.created_at
  FROM public.audit_logs a
  WHERE a.organization_id = _org_id
    AND (_from IS NULL OR a.created_at >= _from)
    AND (_to IS NULL OR a.created_at < _to)
    AND (_action IS NULL OR a.action::text = _action)
    AND (_table_name IS NULL OR a.table_name = _table_name)
    AND (_actor_id IS NULL OR a.actor_id = _actor_id)
    -- cursor: (created_at, id) estritamente posterior ao ultimo item exportado
    AND (
      _after_created_at IS NULL
      OR a.created_at > _after_created_at
      OR (a.created_at = _after_created_at AND (_after_id IS NULL OR a.id > _after_id))
    )
  ORDER BY a.created_at ASC, a.id ASC
  LIMIT _lim;
END;
$function$;
CREATE OR REPLACE FUNCTION public.export_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid DEFAULT NULL::uuid, _subject_handles text[] DEFAULT NULL::text[], _subject_urls text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _email text;
  _handles text[];
  _urls text[];
  _stakeholders jsonb;
  _lusha jsonb;
  _suppressions jsonb;
  _memberships jsonb;
  _profile jsonb;
  _campaign jsonb;
  _instagram jsonb;
  _web jsonb;
  _activities int;
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode exportar dados de titular' USING ERRCODE = '42501';
  END IF;

  IF _subject_email IS NULL OR position('@' in _subject_email) <= 1 THEN
    RAISE EXCEPTION 'email do titular invalido' USING ERRCODE = '22023';
  END IF;

  _email := lower(btrim(_subject_email));
  SELECT coalesce(array_agg(distinct lower(btrim(replace(h, '@', '')))), '{}'::text[])
    INTO _handles
    FROM unnest(coalesce(_subject_handles, '{}'::text[])) AS h
   WHERE btrim(h) <> '';
  _urls := coalesce(_subject_urls, '{}'::text[]);

  SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.created_at), '[]'::jsonb)
    INTO _stakeholders
  FROM public.stakeholders s
  WHERE s.organization_id = _org_id
    AND (lower(s.email) = _email OR (_subject_user_id IS NOT NULL AND s.user_id = _subject_user_id));

  SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.created_at), '[]'::jsonb)
    INTO _lusha
  FROM public.lusha_contacts l
  WHERE l.organization_id = _org_id
    AND lower(l.email) = _email;

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.created_at), '[]'::jsonb)
    INTO _suppressions
  FROM public.email_suppressions e
  WHERE e.organization_id = _org_id
    AND lower(e.email) = _email;

  SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.created_at), '[]'::jsonb)
    INTO _memberships
  FROM public.organization_members m
  WHERE m.organization_id = _org_id
    AND _subject_user_id IS NOT NULL
    AND m.user_id = _subject_user_id;

  IF _subject_user_id IS NOT NULL THEN
    SELECT to_jsonb(p) INTO _profile FROM public.profiles p WHERE p.id = _subject_user_id;
  END IF;

  -- Item 49: abordagem em campanha de e-mail.
  SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.created_at), '[]'::jsonb)
    INTO _campaign
  FROM public.campaign_recipients c
  WHERE c.organization_id = _org_id
    AND lower(c.email) = _email;

  -- Item 49: perfil raspado do Instagram (@handle).
  SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.created_at), '[]'::jsonb)
    INTO _instagram
  FROM public.instagram_scrape_results i
  WHERE i.organization_id = _org_id
    AND cardinality(_handles) > 0
    AND lower(btrim(replace(i.target_value, '@', ''))) = ANY (_handles);

  -- Item 49: paginas raspadas (URL do perfil ou da materia).
  SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY w.created_at), '[]'::jsonb)
    INTO _web
  FROM public.web_scrape_results w
  WHERE w.organization_id = _org_id
    AND cardinality(_urls) > 0
    AND (w.url = ANY (_urls) OR w.final_url = ANY (_urls));

  SELECT count(*)::int INTO _activities
  FROM public.deal_activities a
  WHERE a.organization_id = _org_id
    AND (
      lower(coalesce(a.content, '')) LIKE '%' || _email || '%'
      OR lower(coalesce(a.title, '')) LIKE '%' || _email || '%'
    );

  _result := jsonb_build_object(
    'organization_id', _org_id,
    'generated_at', now(),
    'generated_by', auth.uid(),
    'subject', jsonb_build_object(
      'email', _email,
      'user_id', _subject_user_id,
      'handles', to_jsonb(_handles),
      'urls', to_jsonb(_urls),
      'legal_basis', 'LGPD art. 18 II / GDPR art. 15 (direito de acesso e portabilidade)'
    ),
    'stakeholders', _stakeholders,
    'lusha_contacts', _lusha,
    'email_suppressions', _suppressions,
    'memberships', _memberships,
    'profile', _profile,
    'campaign_recipients', _campaign,
    'instagram_scrape_results', _instagram,
    'web_scrape_results', _web,
    'deal_activities_mentioning_subject', _activities,
    'counts', jsonb_build_object(
      'stakeholders', jsonb_array_length(_stakeholders),
      'lusha_contacts', jsonb_array_length(_lusha),
      'email_suppressions', jsonb_array_length(_suppressions),
      'memberships', jsonb_array_length(_memberships),
      'campaign_recipients', jsonb_array_length(_campaign),
      'instagram_scrape_results', jsonb_array_length(_instagram),
      'web_scrape_results', jsonb_array_length(_web),
      'deal_activities', _activities
    )
  );

  RETURN _result;
END;
$function$;
CREATE OR REPLACE FUNCTION public.fulfill_dsar_request(_org_id uuid, _request_id uuid, _notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _req public.data_subject_requests%ROWTYPE;
  _payload jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode atender pedido de titular' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO _req
  FROM public.data_subject_requests
  WHERE id = _request_id AND organization_id = _org_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido nao encontrado nesta organizacao' USING ERRCODE = 'P0002';
  END IF;

  IF _req.status = 'completed' THEN
    RETURN jsonb_build_object('status', 'already_completed', 'request_id', _request_id);
  END IF;

  IF _req.request_type = 'erasure' THEN
    _payload := public.erase_subject_data(
      _org_id := _org_id,
      _subject_email := _req.subject_email,
      _subject_user_id := _req.subject_user_id,
      _reason := 'dsar:' || _request_id::text,
      _subject_handles := _req.subject_handles,
      _subject_urls := _req.subject_urls
    );
  ELSE
    _payload := public.export_subject_data(
      _org_id := _org_id,
      _subject_email := _req.subject_email,
      _subject_user_id := _req.subject_user_id,
      _subject_handles := _req.subject_handles,
      _subject_urls := _req.subject_urls
    );
  END IF;

  UPDATE public.data_subject_requests
     SET status = 'completed',
         completed_at = now(),
         handled_by = auth.uid(),
         notes = coalesce(_notes, notes),
         result_summary = _payload,
         updated_at = now()
   WHERE id = _request_id;

  RETURN jsonb_build_object(
    'status', 'completed',
    'request_id', _request_id,
    'request_type', _req.request_type,
    'result', _payload
  );
END;
$function$;
CREATE OR REPLACE FUNCTION public.generate_scim_token(p_org_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_token text;
  v_hash  text;
BEGIN
  -- Somente admin pode gerar token SCIM
  IF NOT has_org_role(p_org_id, auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  -- Token aleatorio de 32 bytes em hex
  v_token := encode(gen_random_bytes(32), 'hex');
  v_hash  := encode(sha256(v_token::bytea), 'hex');

  UPDATE public.organizations
     SET scim_token_hash = v_hash
   WHERE id = p_org_id;

  -- Retorna o token em texto-plano UMA vez; o hash fica no banco
  RETURN v_token;
END;
$function$;
CREATE OR REPLACE FUNCTION public.limpar_restos_de_empresa_apagada(_confirmar boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  _fk        record;
  _coluna    text;
  _afetadas  bigint;
  _itens     jsonb := '[]'::jsonb;
  _total     bigint := 0;
  _validadas int := 0;
BEGIN
  PERFORM public.assert_service_or_platform_admin();

  IF NOT _confirmar THEN
    RETURN jsonb_build_object(
      'confirmado', false,
      'aviso', 'Nada foi alterado. Chame de novo com _confirmar := true para limpar.',
      'previa', public.restos_de_empresa_apagada()
    );
  END IF;

  -- `audit_logs` e append-only: a trilha fica, so o ponteiro quebrado vira NULL.
  PERFORM set_config('lux.audit_logs_purge', 'on', true);

  FOR _fk IN
    SELECT c.oid, c.conname, c.conrelid, c.conrelid::regclass::text AS tabela,
           c.convalidated, c.conkey
      FROM pg_constraint c
     WHERE c.contype = 'f'
       AND c.confrelid = 'public.organizations'::regclass
     ORDER BY c.conrelid::regclass::text
  LOOP
    SELECT a.attname INTO _coluna
      FROM unnest(_fk.conkey) AS k(attnum)
      JOIN pg_attribute a ON a.attrelid = _fk.conrelid AND a.attnum = k.attnum
     LIMIT 1;

    IF _fk.tabela = 'audit_logs' THEN
      EXECUTE format(
        'UPDATE %s t SET %I = NULL WHERE t.%I IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = t.%I)',
        _fk.tabela, _coluna, _coluna, _coluna
      );
    ELSE
      EXECUTE format(
        'DELETE FROM %s t WHERE t.%I IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = t.%I)',
        _fk.tabela, _coluna, _coluna, _coluna
      );
    END IF;
    GET DIAGNOSTICS _afetadas = ROW_COUNT;

    IF _afetadas > 0 THEN
      _itens := _itens || jsonb_build_object(
        'tabela', _fk.tabela,
        'coluna', _coluna,
        'afetadas', _afetadas,
        'acao', CASE WHEN _fk.tabela = 'audit_logs' THEN 'ponteiro_anulado' ELSE 'removidas' END
      );
      _total := _total + _afetadas;
    END IF;

    -- Sem resto, a chave pode passar a valer para o passado tambem.
    IF NOT _fk.convalidated THEN
      BEGIN
        EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I', _fk.tabela, _fk.conname);
        _validadas := _validadas + 1;
      EXCEPTION WHEN others THEN
        _itens := _itens || jsonb_build_object(
          'tabela', _fk.tabela,
          'constraint', _fk.conname,
          'validacao_falhou', SQLERRM
        );
      END;
    END IF;
  END LOOP;

  PERFORM set_config('lux.audit_logs_purge', 'off', true);

  RETURN jsonb_build_object(
    'confirmado', true,
    'limpo_em', now(),
    'registros_afetados', _total,
    'chaves_validadas', _validadas,
    'detalhe', _itens
  );
END;
$function$;
CREATE OR REPLACE FUNCTION public.lixeira_excluir_definitivo(_org_id uuid, _tabela text, _id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_linhas integer;
BEGIN
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  EXECUTE format(
    'DELETE FROM public.%I
      WHERE id = $1 AND organization_id = $2 AND deleted_at IS NOT NULL',
    _tabela
  ) USING _id, _org_id;

  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  RETURN v_linhas;
END;
$function$;
CREATE OR REPLACE FUNCTION public.lixeira_restaurar(_org_id uuid, _tabela text, _id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_linhas integer;
BEGIN
  PERFORM public.lixeira_exige_admin(_org_id, _tabela);

  EXECUTE format(
    'UPDATE public.%I SET deleted_at = NULL
      WHERE id = $1 AND organization_id = $2 AND deleted_at IS NOT NULL',
    _tabela
  ) USING _id, _org_id;

  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  RETURN v_linhas;
END;
$function$;
CREATE OR REPLACE FUNCTION public.message_channel_save(_channel_id uuid, _channel text, _name text, _account_ref text, _from_number text, _secret text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.public_api_list(_key_hash text, _table_name text, _limit integer DEFAULT 50, _offset integer DEFAULT 0, _name text DEFAULT NULL::text, _sector text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_auth   RECORD;
  v_limit  INTEGER := greatest(coalesce(_limit, 50), 1);
  v_offset INTEGER := greatest(coalesce(_offset, 0), 0);
  v_where  TEXT;
  v_items  JSON;
  v_total  BIGINT;
BEGIN
  PERFORM set_config('TimeZone', 'UTC', true);

  IF _table_name IS NULL
     OR _table_name NOT IN ('companies', 'deals', 'stakeholders') THEN
    RAISE EXCEPTION 'recurso nao permitido na API publica: %', _table_name;
  END IF;

  SELECT * INTO v_auth FROM public.authenticate_api_key(_key_hash, 600);

  IF v_auth.key_id IS NULL THEN
    RETURN json_build_object('status', 401);
  END IF;

  IF v_auth.allowed IS NOT TRUE THEN
    RETURN json_build_object(
      'status', 429,
      'current_count', v_auth.current_count,
      'reset_at', v_auth.reset_at
    );
  END IF;

  -- Etapa 128: escopo da conta, com reserva por usuario para chave sem org.
  IF v_auth.organization_id IS NOT NULL THEN
    v_where := format('t.organization_id = %L', v_auth.organization_id);
  ELSE
    v_where := format('t.user_id = %L', v_auth.user_id);
  END IF;

  -- Lixeira (ADR-008): so as tabelas que tem a coluna.
  IF _table_name IN ('companies', 'deals') THEN
    v_where := v_where || ' AND t.deleted_at IS NULL';
  END IF;

  IF _name IS NOT NULL THEN
    v_where := v_where || format(' AND t.name ILIKE %L', '%' || _name || '%');
  END IF;

  IF _sector IS NOT NULL THEN
    v_where := v_where || format(' AND t.sector ILIKE %L', '%' || _sector || '%');
  END IF;

  EXECUTE format('SELECT count(*) FROM public.%I t WHERE %s', _table_name, v_where)
     INTO v_total;

  EXECUTE format(
    'SELECT coalesce(json_agg(t), ''[]''::json) FROM ('
    || ' SELECT * FROM public.%I t WHERE %s'
    || ' ORDER BY t.created_at DESC LIMIT %s OFFSET %s'
    || ') t',
    _table_name, v_where, v_limit, v_offset
  ) INTO v_items;

  RETURN json_build_object(
    'status', 200,
    'items', v_items,
    'total', v_total,
    'key_id', v_auth.key_id,
    'user_id', v_auth.user_id,
    'prefix', v_auth.prefix,
    'organization_id', v_auth.organization_id
  );
END;
$function$;
CREATE OR REPLACE FUNCTION public.reatribuir_registros(p_org uuid, p_de uuid, p_para uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_empresas integer := 0;
  v_negocios integer := 0;
  v_tarefas integer := 0;
  v_atividades integer := 0;
  v_campanhas integer := 0;
begin
  if auth.uid() is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  if not public.has_org_role(p_org, auth.uid(), 'admin') then
    raise exception 'somente admin da organizacao pode reatribuir registros' using errcode = '42501';
  end if;

  if p_de = p_para then
    raise exception 'origem e destino sao o mesmo usuario' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = p_para
  ) then
    raise exception 'o destino precisa ser membro da organizacao' using errcode = '22023';
  end if;

  perform set_config('lux.reatribuicao_org', p_org::text, true);

  update public.companies set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_empresas = row_count;

  update public.deals set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_negocios = row_count;

  update public.deal_tasks set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_tarefas = row_count;

  update public.deal_activities set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_atividades = row_count;

  update public.campaigns set user_id = p_para
   where organization_id = p_org and user_id = p_de;
  get diagnostics v_campanhas = row_count;

  perform set_config('lux.reatribuicao_org', '', true);

  -- Quem ja saiu so' e' origem valida se deixou algo para tras nesta organizacao.
  if v_empresas + v_negocios + v_tarefas + v_atividades + v_campanhas = 0
     and not exists (
       select 1 from public.organization_members m
       where m.organization_id = p_org and m.user_id = p_de
     )
  then
    raise exception 'a origem nao e membro nem tem registros na organizacao' using errcode = '22023';
  end if;

  return jsonb_build_object(
    'empresas', v_empresas,
    'negocios', v_negocios,
    'tarefas', v_tarefas,
    'atividades', v_atividades,
    'campanhas', v_campanhas,
    'de', p_de,
    'para', p_para
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.replay_web_dead_letter_batch(p_organization_id uuid DEFAULT NULL::uuid, p_dlq_ids uuid[] DEFAULT NULL::uuid[], p_limit integer DEFAULT 50, p_actor uuid DEFAULT NULL::uuid, p_reason text DEFAULT 'manual_replay'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user UUID := COALESCE(p_actor, auth.uid());
  v_global boolean := false;
  v_dlq public.web_scrape_dead_letter;
  v_count INTEGER := 0;
  v_ids UUID[] := ARRAY[]::UUID[];
  v_payload JSONB;
BEGIN
  -- A-161: sem JWT (painel SQL com service_role, pg_cron, restore) o operador
  -- de desastre nao tinha como drenar a fila de TODAS as organizacoes. O portao
  -- canonico decide: service_role ou admin passa e enxerga tudo; qualquer outro
  -- chamador continua limitado as organizacoes de que participa.
  IF v_user IS NULL THEN
    PERFORM public.assert_service_or_admin();
    v_global := true;
  END IF;
  IF NOT v_global AND p_organization_id IS NOT NULL AND NOT public.has_org_role(p_organization_id, v_user, 'admin') THEN
    RAISE EXCEPTION 'Somente administradores da organização podem reprocessar a fila morta'
      USING ERRCODE = '42501';
  END IF;

  FOR v_dlq IN
    SELECT d.* FROM public.web_scrape_dead_letter d
    WHERE d.replayed_at IS NULL
      AND (p_organization_id IS NULL OR d.organization_id = p_organization_id)
      AND (p_dlq_ids IS NULL OR d.id = ANY(p_dlq_ids))
      AND (v_global OR public.has_org_role(d.organization_id, v_user, 'admin'))
    ORDER BY d.failed_at ASC
    LIMIT GREATEST(COALESCE(p_limit, 50), 1)
    FOR UPDATE SKIP LOCKED
  LOOP
    v_payload := v_dlq.payload;
    INSERT INTO public.web_scrape_queue (
      organization_id, user_id, url, formats, extract_schema,
      wait_for_ms, max_bytes, config_hash, trace_id, next_run_at
    ) VALUES (
      v_dlq.organization_id, v_dlq.user_id, v_dlq.url,
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_payload->'formats')), ARRAY['markdown']),
      v_payload->'extract_schema',
      COALESCE((v_payload->>'wait_for_ms')::INTEGER, 0),
      COALESCE((v_payload->>'max_bytes')::INTEGER, 2097152),
      encode(extensions.gen_random_bytes(16), 'hex'),
      COALESCE(v_dlq.trace_id, gen_random_uuid()),
      now()
    );
    UPDATE public.web_scrape_dead_letter SET replayed_at = now() WHERE id = v_dlq.id;
    v_count := v_count + 1;
    v_ids := array_append(v_ids, v_dlq.id);
  END LOOP;

  IF v_count > 0 THEN
    BEGIN
      INSERT INTO public.audit_logs (
        actor_id, table_name, record_id, action, organization_id, metadata
      ) VALUES (
        v_user, 'web_scrape_dead_letter', v_ids[1], 'execute'::audit_action,
        p_organization_id,
        jsonb_build_object(
          'operation', 'replay_web_dead_letter_batch',
          'reason', COALESCE(p_reason, 'manual_replay'),
          'replayed_count', v_count,
          'dlq_ids', to_jsonb(v_ids)
        )
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'audit_log_failed: %', SQLERRM;
    END;
  END IF;

  RETURN jsonb_build_object('replayed_count', v_count, 'dlq_ids', to_jsonb(v_ids));
END;
$function$;
CREATE OR REPLACE FUNCTION public.reset_circuit_breaker(_service_name text)
 RETURNS circuit_breakers
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_row public.circuit_breakers;
BEGIN
  -- A-014: a checagem manual antiga so reclamava quando havia usuario, entao
  -- chamada sem usuario passava direto. A trava central fecha por padrao.
  PERFORM public.assert_service_or_platform_admin();

  IF _service_name IS NULL OR length(trim(_service_name)) = 0 THEN
    RAISE EXCEPTION 'service_name é obrigatório';
  END IF;

  UPDATE public.circuit_breakers
  SET state = 'closed',
      failure_count = 0,
      last_failure_at = NULL,
      opened_at = NULL
  WHERE service_name = _service_name
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Circuit breaker não encontrado: %', _service_name;
  END IF;

  RETURN v_row;
END;
$function$;
CREATE OR REPLACE FUNCTION public.rollback_retry_advisory(_advisory_id uuid)
 RETURNS org_retry_policies
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  adv public.retry_policy_advisories%ROWTYPE;
  result public.org_retry_policies%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO adv FROM public.retry_policy_advisories WHERE id = _advisory_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'advisory not found' USING ERRCODE = 'P0002';
  END IF;
  IF adv.applied_at IS NULL THEN
    RAISE EXCEPTION 'advisory not applied' USING ERRCODE = '55000';
  END IF;
  IF adv.rolled_back_at IS NOT NULL THEN
    RAISE EXCEPTION 'advisory already rolled back' USING ERRCODE = '55000';
  END IF;
  IF adv.applied_scope <> 'org' OR adv.organization_id IS NULL THEN
    RAISE EXCEPTION 'only org-scoped advisories can be rolled back' USING ERRCODE = '55000';
  END IF;
  IF NOT public.has_org_role(adv.organization_id, uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF adv.previous_policy IS NULL THEN
    RAISE EXCEPTION 'no previous policy stored' USING ERRCODE = '55000';
  END IF;

  UPDATE public.retry_policy_advisories
     SET rolled_back_at = now(), rolled_back_by = uid
   WHERE id = adv.id;

  INSERT INTO public.org_retry_policies (organization_id, policy, source_advisory_id, updated_at, updated_by)
  VALUES (adv.organization_id, adv.previous_policy, NULL, now(), uid)
  ON CONFLICT (organization_id) DO UPDATE
    SET policy = EXCLUDED.policy,
        source_advisory_id = NULL,
        updated_at = now(),
        updated_by = uid
  RETURNING * INTO result;

  RETURN result;
END;
$function$;
CREATE OR REPLACE FUNCTION public.set_org_cnpj_auto_enrich(p_org_id uuid, p_enabled boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(p_org_id, _uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da organizacao' USING ERRCODE = '42501';
  END IF;

  UPDATE public.organizations
     SET cnpj_auto_enrich_enabled = COALESCE(p_enabled, true),
         updated_at = now()
   WHERE id = p_org_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'organizacao inexistente' USING ERRCODE = 'P0002';
  END IF;

  RETURN jsonb_build_object('enabled', COALESCE(p_enabled, true), 'can_manage', true);
END;
$function$;
CREATE OR REPLACE FUNCTION public.set_org_credit_budget(_org_id uuid, _monthly_credit_limit integer, _provider text DEFAULT 'lusha'::text)
 RETURNS TABLE(configured boolean, monthly_credit_limit integer, used_credits integer, remaining_credits integer, exceeded boolean, period_start timestamp with time zone, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode definir teto de credito' USING ERRCODE = '42501';
  END IF;

  IF _provider IS NULL OR _provider NOT IN ('lusha') THEN
    RAISE EXCEPTION 'provedor sem teto suportado: %', coalesce(_provider, 'null') USING ERRCODE = '22023';
  END IF;

  IF _monthly_credit_limit IS NULL THEN
    DELETE FROM public.org_credit_budgets
     WHERE organization_id = _org_id AND provider = _provider;
  ELSE
    IF _monthly_credit_limit < 0 THEN
      RAISE EXCEPTION 'teto de credito nao pode ser negativo' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.org_credit_budgets (organization_id, provider, monthly_credit_limit, updated_by)
    VALUES (_org_id, _provider, _monthly_credit_limit, auth.uid())
    ON CONFLICT ON CONSTRAINT org_credit_budgets_org_provider_key
    DO UPDATE SET monthly_credit_limit = EXCLUDED.monthly_credit_limit,
                  updated_by = EXCLUDED.updated_by,
                  updated_at = now();
  END IF;

  RETURN QUERY SELECT * FROM public.org_credit_budget_status(_org_id, _provider);
END;
$function$;
CREATE OR REPLACE FUNCTION public.set_org_mfa_required(p_org_id uuid, p_required boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;
  IF NOT public.has_org_role(p_org_id, _uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'somente administrador da organizacao' USING ERRCODE = '42501';
  END IF;

  UPDATE public.organizations SET mfa_required = COALESCE(p_required, false) WHERE id = p_org_id;

  RETURN jsonb_build_object('enforced', COALESCE(p_required, false));
END;
$function$;
CREATE OR REPLACE FUNCTION public.set_pii_rule(_org_id uuid, _category text, _action text DEFAULT 'mask'::text, _enabled boolean DEFAULT true)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode alterar regras de PII' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.pii_redaction_rules (organization_id, category, action, enabled)
  VALUES (_org_id, _category, _action, _enabled)
  ON CONFLICT ON CONSTRAINT pii_redaction_rules_unique
  DO UPDATE SET action = EXCLUDED.action, enabled = EXCLUDED.enabled, updated_at = now();

  RETURN true;
END;
$function$;
CREATE OR REPLACE FUNCTION public.set_places_api_new_flag(_enabled boolean)
 RETURNS feature_flags
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  result public.feature_flags%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_role(uid, 'admin'::app_role) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.feature_flags (flag_key, is_enabled, config)
  VALUES (
    'use_places_api_new',
    COALESCE(_enabled, false),
    jsonb_build_object(
      'description', 'Melhoria #3 — usa Places API (New) oficial em vez de scraping HTML. Requer conector Google Maps linkado.',
      'requires_connector', 'google_maps'
    )
  )
  ON CONFLICT (flag_key) DO UPDATE
    SET is_enabled = COALESCE(_enabled, false),
        updated_at = now()
  RETURNING * INTO result;

  RETURN result;
END;
$function$;
CREATE OR REPLACE FUNCTION public.set_require_admin_mfa_flag(_enabled boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _row public.feature_flags%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_role(_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas administrador da plataforma pode mudar a politica de MFA' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.feature_flags (flag_key, is_enabled, config)
  VALUES (
    'require_admin_mfa',
    COALESCE(_enabled, false),
    jsonb_build_object(
      'description', 'Etapa 153 — exige segundo fator cadastrado de quem tem papel admin (plataforma ou organizacao) antes de liberar o app.',
      'recovery', 'Desligar esta flag devolve o acesso ao administrador que perdeu o dispositivo.'
    )
  )
  ON CONFLICT (flag_key) DO UPDATE
    SET is_enabled = COALESCE(_enabled, false),
        updated_at = now()
  RETURNING * INTO _row;

  RETURN jsonb_build_object('flag_key', _row.flag_key, 'is_enabled', _row.is_enabled);
END;
$function$;
CREATE OR REPLACE FUNCTION public.transferir_propriedade(p_org uuid, p_novo_dono uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_dono_atual uuid;
begin
  if auth.uid() is null then
    raise exception 'sem sessao' using errcode = '42501';
  end if;

  select o.owner_id into v_dono_atual
    from public.organizations o
   where o.id = p_org;

  if v_dono_atual is null then
    raise exception 'organizacao nao encontrada' using errcode = '22023';
  end if;

  if v_dono_atual <> auth.uid() then
    raise exception 'somente o dono atual pode transferir a propriedade' using errcode = '42501';
  end if;

  if p_novo_dono = v_dono_atual then
    raise exception 'o destino ja e o dono' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = p_novo_dono
  ) then
    raise exception 'o novo dono precisa ser membro da organizacao' using errcode = '22023';
  end if;

  -- Dono sem papel de admin fica sem acesso administrativo: promove antes de trocar.
  update public.organization_members
     set role = 'admin'
   where organization_id = p_org and user_id = p_novo_dono and role <> 'admin';

  update public.organizations
     set owner_id = p_novo_dono
   where id = p_org;

  return jsonb_build_object('organizacao', p_org, 'dono_anterior', v_dono_atual, 'novo_dono', p_novo_dono);
end;
$function$;
CREATE OR REPLACE FUNCTION public.treinar_lead_score_modelo(_org_id uuid)
 RETURNS lead_score_models
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_privileged boolean;
  v_pos int;
  v_neg int;
  v_pesos jsonb;
  v_min numeric;
  v_max numeric;
  v_avg_pos numeric;
  v_avg_neg numeric;
  v_limiar int;
  v_acuracia numeric;
  v_versao text;
  v_row public.lead_score_models;
begin
  v_privileged :=
       coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
    OR coalesce(nullif(current_setting('request.jwt.role', true), ''), '') = 'service_role'
    OR session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                        'supabase_storage_admin', 'supabase_realtime_admin')
    OR (auth.uid() IS NOT NULL AND public.has_org_role(_org_id, auth.uid(), 'admin'));

  -- GUARD: so admin da organizacao (ou service/cron) pode treinar o modelo.
  if not v_privileged then
    raise exception 'Proibido: treinar_lead_score_modelo exige admin da organizacao ou service_role'
      using errcode = '42501';
  end if;

  select count(*) filter (where a.y = 1), count(*) filter (where a.y = 0),
         jsonb_build_object(
           'cargo_decisor', round(coalesce(avg(a.cargo_decisor) filter (where a.y = 1), 0) - coalesce(avg(a.cargo_decisor) filter (where a.y = 0), 0), 6),
           'cargo_gestor', round(coalesce(avg(a.cargo_gestor) filter (where a.y = 1), 0) - coalesce(avg(a.cargo_gestor) filter (where a.y = 0), 0), 6),
           'cargo_operacional', round(coalesce(avg(a.cargo_operacional) filter (where a.y = 1), 0) - coalesce(avg(a.cargo_operacional) filter (where a.y = 0), 0), 6),
           'tem_email', round(coalesce(avg(a.tem_email) filter (where a.y = 1), 0) - coalesce(avg(a.tem_email) filter (where a.y = 0), 0), 6),
           'tem_telefone', round(coalesce(avg(a.tem_telefone) filter (where a.y = 1), 0) - coalesce(avg(a.tem_telefone) filter (where a.y = 0), 0), 6),
           'tem_linkedin', round(coalesce(avg(a.tem_linkedin) filter (where a.y = 1), 0) - coalesce(avg(a.tem_linkedin) filter (where a.y = 0), 0), 6),
           'contato_30d', round(coalesce(avg(a.contato_30d) filter (where a.y = 1), 0) - coalesce(avg(a.contato_30d) filter (where a.y = 0), 0), 6),
           'confianca', round(coalesce(avg(a.confianca) filter (where a.y = 1), 0) - coalesce(avg(a.confianca) filter (where a.y = 0), 0), 6),
           'rede_ampla', round(coalesce(avg(a.rede_ampla) filter (where a.y = 1), 0) - coalesce(avg(a.rede_ampla) filter (where a.y = 0), 0), 6)
         )
    into v_pos, v_neg, v_pesos
    from public.lead_score_amostra(_org_id) a;

  if coalesce(v_pos, 0) < 5 or coalesce(v_neg, 0) < 5 then
    raise exception 'Amostra insuficiente para treinar: % ganho(s) e % perdido(s); minimo de 5 de cada',
      coalesce(v_pos, 0), coalesce(v_neg, 0)
      using errcode = '22023';
  end if;

  select min(b.bruto), max(b.bruto),
         avg(b.bruto) filter (where b.y = 1), avg(b.bruto) filter (where b.y = 0)
    into v_min, v_max, v_avg_pos, v_avg_neg
    from public.lead_score_bruto(_org_id, v_pesos) b;

  if v_min is null or v_max is null or v_max - v_min <= 0 then
    raise exception 'Sinais sem variancia na amostra: modelo nao treinado'
      using errcode = '22023';
  end if;

  v_limiar := round(100 * greatest(0, least(1, ((coalesce(v_avg_pos, v_min) + coalesce(v_avg_neg, v_min)) / 2 - v_min) / (v_max - v_min))));

  select round(avg(case when (t.y = 1 and t.sc >= v_limiar) or (t.y = 0 and t.sc < v_limiar) then 1 else 0 end), 4)
    into v_acuracia
    from (
      select b.y, 100 * greatest(0, least(1, (b.bruto - v_min) / (v_max - v_min))) as sc
        from public.lead_score_bruto(_org_id, v_pesos) b
    ) t;

    -- clock_timestamp + sufixo aleatorio: dois treinos no mesmo segundo nao colidem na unique (org, versao)
  v_versao := 'v' || to_char(clock_timestamp() at time zone 'utc', 'YYYYMMDDHH24MISS') || '-' || substr(md5(random()::text), 1, 4);

  update public.lead_score_models
     set ativo = false
   where organization_id = _org_id and ativo;

  insert into public.lead_score_models
    (organization_id, versao, amostra_n, positivos, negativos, acuracia, pesos, escala, limiar, ativo, criado_por)
  values
    (_org_id, v_versao, v_pos + v_neg, v_pos, v_neg, v_acuracia, v_pesos,
     jsonb_build_object('min', round(v_min, 6), 'max', round(v_max, 6)), v_limiar, true, auth.uid())
  returning * into v_row;

  return v_row;
end;
$function$;
DROP POLICY IF EXISTS "Actor view own orgless audit logs" ON public."audit_logs";
CREATE POLICY "Actor view own orgless audit logs" ON public.audit_logs AS PERMISSIVE FOR SELECT TO authenticated USING (((organization_id IS NULL) AND (actor_id = auth.uid())));
DROP POLICY IF EXISTS "Admins view audit logs" ON public."audit_logs";
CREATE POLICY "Admins view audit logs" ON public.audit_logs AS PERMISSIVE FOR SELECT TO public USING (((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND has_permission(organization_id, auth.uid(), 'audit_logs'::text, 'view'::text)));
DROP POLICY IF EXISTS "Admins view org audit logs" ON public."audit_logs";
CREATE POLICY "Admins view org audit logs" ON public.audit_logs AS PERMISSIVE FOR SELECT TO public USING (((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND has_permission(organization_id, auth.uid(), 'audit_logs'::text, 'view'::text)));
DROP POLICY IF EXISTS "Users can delete automation steps for their organization" ON public."automation_steps";
CREATE POLICY "Users can delete automation steps for their organization" ON public.automation_steps AS PERMISSIVE FOR DELETE TO public USING ((organization_id IN ( SELECT organization_members.organization_id
   FROM organization_members
  WHERE (organization_members.user_id = auth.uid()))));
DROP POLICY IF EXISTS "Users can insert automation steps for their organization" ON public."automation_steps";
CREATE POLICY "Users can insert automation steps for their organization" ON public.automation_steps AS PERMISSIVE FOR INSERT TO public WITH CHECK ((organization_id IN ( SELECT organization_members.organization_id
   FROM organization_members
  WHERE (organization_members.user_id = auth.uid()))));
DROP POLICY IF EXISTS "Users can update automation steps for their organization" ON public."automation_steps";
CREATE POLICY "Users can update automation steps for their organization" ON public.automation_steps AS PERMISSIVE FOR UPDATE TO public USING ((organization_id IN ( SELECT organization_members.organization_id
   FROM organization_members
  WHERE (organization_members.user_id = auth.uid()))));
DROP POLICY IF EXISTS "bi_embed_tokens_admin_delete" ON public."bi_embed_tokens";
CREATE POLICY bi_embed_tokens_admin_delete ON public.bi_embed_tokens AS PERMISSIVE FOR DELETE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "bi_embed_tokens_admin_insert" ON public."bi_embed_tokens";
CREATE POLICY bi_embed_tokens_admin_insert ON public.bi_embed_tokens AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (created_by = auth.uid())));
DROP POLICY IF EXISTS "bi_embed_tokens_admin_update" ON public."bi_embed_tokens";
CREATE POLICY bi_embed_tokens_admin_update ON public.bi_embed_tokens AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role)) WITH CHECK (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Matriz permite apagar companies" ON public."companies";
CREATE POLICY "Matriz permite apagar companies" ON public.companies AS PERMISSIVE FOR DELETE TO authenticated USING (has_permission(organization_id, auth.uid(), 'companies'::text, 'delete'::text));
DROP POLICY IF EXISTS "Matriz permite atualizar companies" ON public."companies";
CREATE POLICY "Matriz permite atualizar companies" ON public.companies AS PERMISSIVE FOR UPDATE TO authenticated USING (has_permission(organization_id, auth.uid(), 'companies'::text, 'update'::text)) WITH CHECK ((has_permission(organization_id, auth.uid(), 'companies'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'companies'::text, 'delete'::text))));
DROP POLICY IF EXISTS "Matriz permite inserir companies" ON public."companies";
CREATE POLICY "Matriz permite inserir companies" ON public.companies AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_permission(organization_id, auth.uid(), 'companies'::text, 'create'::text));
DROP POLICY IF EXISTS "Members view companies" ON public."companies";
CREATE POLICY "Members view companies" ON public.companies AS PERMISSIVE FOR SELECT TO authenticated USING (((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND pode_ver_registro(visibility, user_id, organization_id)));
DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de companies" ON public."companies";
CREATE POLICY "Quem pode excluir enxerga a lixeira de companies" ON public.companies AS PERMISSIVE FOR SELECT TO authenticated USING (((deleted_at IS NOT NULL) AND (has_permission(organization_id, auth.uid(), 'companies'::text, 'delete'::text) OR has_org_role(organization_id, auth.uid(), 'admin'::app_role))));
DROP POLICY IF EXISTS "org members delete ig queue" ON public."instagram_scrape_queue";
CREATE POLICY "org members delete ig queue" ON public.instagram_scrape_queue AS PERMISSIVE FOR DELETE TO authenticated USING ((organization_id IN ( SELECT organization_members.organization_id
   FROM organization_members
  WHERE (organization_members.user_id = auth.uid()))));
DROP POLICY IF EXISTS "org members update ig queue" ON public."instagram_scrape_queue";
CREATE POLICY "org members update ig queue" ON public.instagram_scrape_queue AS PERMISSIVE FOR UPDATE TO authenticated USING ((organization_id IN ( SELECT organization_members.organization_id
   FROM organization_members
  WHERE (organization_members.user_id = auth.uid()))));
DROP POLICY IF EXISTS "org members write ig queue" ON public."instagram_scrape_queue";
CREATE POLICY "org members write ig queue" ON public.instagram_scrape_queue AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((organization_id IN ( SELECT organization_members.organization_id
   FROM organization_members
  WHERE (organization_members.user_id = auth.uid()))));
DROP POLICY IF EXISTS "Users can delete own notifications" ON public."notifications";
CREATE POLICY "Users can delete own notifications" ON public.notifications AS PERMISSIVE FOR DELETE TO authenticated USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can insert own notifications" ON public."notifications";
CREATE POLICY "Users can insert own notifications" ON public.notifications AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update own notifications" ON public."notifications";
CREATE POLICY "Users can update own notifications" ON public.notifications AS PERMISSIVE FOR UPDATE TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can view own notifications" ON public."notifications";
CREATE POLICY "Users can view own notifications" ON public.notifications AS PERMISSIVE FOR SELECT TO authenticated USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS "admins can manage integrations" ON public."org_integrations";
CREATE POLICY "admins can manage integrations" ON public.org_integrations AS PERMISSIVE FOR ALL TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role)) WITH CHECK (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins delete role_permissions" ON public."role_permissions";
CREATE POLICY "Admins delete role_permissions" ON public.role_permissions AS PERMISSIVE FOR DELETE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins insert role_permissions" ON public."role_permissions";
CREATE POLICY "Admins insert role_permissions" ON public.role_permissions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins update role_permissions" ON public."role_permissions";
CREATE POLICY "Admins update role_permissions" ON public.role_permissions AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role)) WITH CHECK (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins delete scrape_results" ON public."scrape_results";
CREATE POLICY "Admins delete scrape_results" ON public.scrape_results AS PERMISSIVE FOR DELETE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Members insert scrape_results" ON public."scrape_results";
CREATE POLICY "Members insert scrape_results" ON public.scrape_results AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (is_org_member(organization_id, auth.uid()));
DROP POLICY IF EXISTS "Members view scrape_results" ON public."scrape_results";
CREATE POLICY "Members view scrape_results" ON public.scrape_results AS PERMISSIVE FOR SELECT TO authenticated USING (is_org_member(organization_id, auth.uid()));
DROP POLICY IF EXISTS "SDR+ update scrape_results" ON public."scrape_results";
CREATE POLICY "SDR+ update scrape_results" ON public.scrape_results AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'sdr'::app_role)) WITH CHECK (has_org_role(organization_id, auth.uid(), 'sdr'::app_role));
DROP POLICY IF EXISTS "Users can delete own scrape_results" ON public."scrape_results";
CREATE POLICY "Users can delete own scrape_results" ON public.scrape_results AS PERMISSIVE FOR DELETE TO authenticated USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS "Matriz permite apagar stakeholders" ON public."stakeholders";
CREATE POLICY "Matriz permite apagar stakeholders" ON public.stakeholders AS PERMISSIVE FOR DELETE TO authenticated USING (has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'delete'::text));
DROP POLICY IF EXISTS "Matriz permite atualizar stakeholders" ON public."stakeholders";
CREATE POLICY "Matriz permite atualizar stakeholders" ON public.stakeholders AS PERMISSIVE FOR UPDATE TO authenticated USING (has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'update'::text)) WITH CHECK ((has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'update'::text) AND ((deleted_at IS NULL) OR has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'delete'::text))));
DROP POLICY IF EXISTS "Matriz permite inserir stakeholders" ON public."stakeholders";
CREATE POLICY "Matriz permite inserir stakeholders" ON public.stakeholders AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_permission(organization_id, auth.uid(), 'stakeholders'::text, 'create'::text));
DROP POLICY IF EXISTS "Members view stakeholders" ON public."stakeholders";
CREATE POLICY "Members view stakeholders" ON public.stakeholders AS PERMISSIVE FOR SELECT TO authenticated USING ((is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL)));
DROP POLICY IF EXISTS "Admins delete webhooks" ON public."webhooks";
CREATE POLICY "Admins delete webhooks" ON public.webhooks AS PERMISSIVE FOR DELETE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins insert webhooks" ON public."webhooks";
CREATE POLICY "Admins insert webhooks" ON public.webhooks AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins update webhooks" ON public."webhooks";
CREATE POLICY "Admins update webhooks" ON public.webhooks AS PERMISSIVE FOR UPDATE TO authenticated USING (has_org_role(organization_id, auth.uid(), 'admin'::app_role)) WITH CHECK (has_org_role(organization_id, auth.uid(), 'admin'::app_role));
CREATE OR REPLACE VIEW v_extensions_audit AS  SELECT e.extname AS extension_name,
    n.nspname AS "current_schema",
    e.extversion AS version,
        CASE n.nspname
            WHEN 'public'::name THEN '??  Em public - candidata � migra��o para extensions'::text
            WHEN 'extensions'::name THEN '?  J� no schema correto'::text
            ELSE '??  Outro schema - OK'::text
        END AS status,
        CASE e.extname
            WHEN 'uuid-ossp'::name THEN '?? CR�TICO: n�o mover sem atualizar SET search_path em todas as fun��es SECURITY DEFINER'::text
            WHEN 'pg_trgm'::name THEN '?? Mov�vel: verificar �ndices GIN/GIST existentes antes'::text
            WHEN 'unaccent'::name THEN '?? Mov�vel: sem efeitos colaterais esperados'::text
            WHEN 'pgcrypto'::name THEN '?? Mov�vel: verificar chamadas a crypt(), digest()'::text
            WHEN 'pg_cron'::name THEN '?? CR�TICO: n�o mover - cron roda como postgres superuser'::text
            ELSE '?? Avaliar individualmente'::text
        END AS migration_risk
   FROM (pg_extension e
     JOIN pg_namespace n ON ((e.extnamespace = n.oid)))
  ORDER BY
        CASE n.nspname
            WHEN 'public'::name THEN 0
            ELSE 1
        END, e.extname;
CREATE OR REPLACE VIEW v_sec_definer_anon_grants AS  SELECT n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS function_args,
    r.rolname AS grantee_role,
    'EXECUTE'::text AS privilege_type,
        CASE
            WHEN (r.rolname = 'anon'::name) THEN '?? CR�TICO'::text
            WHEN ((r.rolname = 'authenticated'::name) AND p.prosecdef) THEN '?? REVISAR'::text
            ELSE '?? OK'::text
        END AS risk_level,
    now() AS checked_at
   FROM (((pg_proc p
     JOIN pg_namespace n ON ((p.pronamespace = n.oid)))
     JOIN pg_auth_members am ON ((am.roleid = ( SELECT pg_roles.oid
           FROM pg_roles
          WHERE (pg_roles.rolname = 'anon'::name)))))
     JOIN pg_roles r ON ((r.oid = am.roleid)))
  WHERE ((p.prosecdef = true) AND (n.nspname = 'public'::name) AND has_function_privilege('anon'::name, p.oid, 'execute'::text))
  ORDER BY
        CASE
            WHEN (r.rolname = 'anon'::name) THEN '?? CR�TICO'::text
            WHEN ((r.rolname = 'authenticated'::name) AND p.prosecdef) THEN '?? REVISAR'::text
            ELSE '?? OK'::text
        END, n.nspname, p.proname;
DROP FUNCTION IF EXISTS aal2_se_administrador();
DROP FUNCTION IF EXISTS exige_empresa();
DROP FUNCTION IF EXISTS exigir_aal2_admin();
DROP FUNCTION IF EXISTS registrar_exportacao(uuid,text,integer);
DO $g$ BEGIN IF to_regclass('cron_http_pedidos') IS NOT NULL THEN IF EXISTS (SELECT 1 FROM cron_http_pedidos) THEN RAISE EXCEPTION 'desfazer recusado: cron_http_pedidos tem dado'; END IF; DROP TABLE cron_http_pedidos; END IF; END $g$;
ALTER TABLE IF EXISTS automation_alerts DROP CONSTRAINT IF EXISTS "automation_alerts_empresa_obrigatoria";
ALTER TABLE IF EXISTS cron_http_pedidos DROP CONSTRAINT IF EXISTS "cron_http_pedidos_pkey";
ALTER TABLE IF EXISTS lusha_dm_search_history DROP CONSTRAINT IF EXISTS "lusha_dm_search_history_empresa_obrigatoria";
DROP INDEX IF EXISTS public."cron_http_pedidos_pkey";
GRANT EXECUTE ON FUNCTION api_latency_percentiles(text,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION audit_stream_set_active(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION can_access(uuid,uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION dlq_top_reasons(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION enqueue_scrape_task(uuid,text,jsonb,integer,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION get_hubspot_api_key(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_service_role() TO authenticated;
GRANT EXECUTE ON FUNCTION seed_default_lost_reasons(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION workflow_run_aguardando(uuid) TO authenticated;

-- 1) as 5 colunas da E022 voltam a aceitar nulo
ALTER TABLE IF EXISTS public.bulk_imports       ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.deal_predictions   ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.job_exports        ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.lead_scores        ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.scheduled_reports  ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.bulk_imports       DROP CONSTRAINT IF EXISTS bulk_imports_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.deal_predictions   DROP CONSTRAINT IF EXISTS deal_predictions_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.job_exports        DROP CONSTRAINT IF EXISTS job_exports_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.lead_scores        DROP CONSTRAINT IF EXISTS lead_scores_empresa_obrigatoria;
ALTER TABLE IF EXISTS public.scheduled_reports  DROP CONSTRAINT IF EXISTS scheduled_reports_empresa_obrigatoria;

-- 2) a restricao de tipos de notificacao volta com a lista original (a E034 acrescentou 'task_due')
ALTER TABLE IF EXISTS public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE IF EXISTS public.notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type = ANY (ARRAY['system','signal','scrape','enrichment','discovery']::text[]));

-- 3) as duas visoes recriadas no corpo acima; nada a fazer aqui.

-- 4) policies que a E014 retirou (automacao e fila de raspagem do Instagram) voltam
--    com o texto original das migrations que as criaram
DROP POLICY IF EXISTS "Users can insert automation steps for their organization" ON public.automation_steps;
CREATE POLICY "Users can insert automation steps for their organization" ON public.automation_steps
  FOR INSERT TO public
  WITH CHECK (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can update automation steps for their organization" ON public.automation_steps;
CREATE POLICY "Users can update automation steps for their organization" ON public.automation_steps
  FOR UPDATE TO public
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete automation steps for their organization" ON public.automation_steps;
CREATE POLICY "Users can delete automation steps for their organization" ON public.automation_steps
  FOR DELETE TO public
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "org members read ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members read ig queue" ON public.instagram_scrape_queue
  FOR SELECT TO authenticated
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "org members write ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members write ig queue" ON public.instagram_scrape_queue
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "org members update ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members update ig queue" ON public.instagram_scrape_queue
  FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "org members delete ig queue" ON public.instagram_scrape_queue;
CREATE POLICY "org members delete ig queue" ON public.instagram_scrape_queue
  FOR DELETE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()));

-- 5) org_integrations volta a ser uma policy so, para tudo (a E011 a separou em quatro)
DROP POLICY IF EXISTS "admins view integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins insert integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins update integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins delete integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins can manage integrations" ON public.org_integrations;
CREATE POLICY "admins can manage integrations" ON public.org_integrations
  FOR ALL TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

-- 6) a funcao company_facet_counts nao pertence a este pacote; os 4 ajudantes de
--    novidades e papeis voltam com o corpo literal da migration que os criou (acima).
COMMIT;

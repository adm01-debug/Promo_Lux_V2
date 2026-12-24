-- A-045: `SET search_path` fixo em toda funcao de `public`.
--
-- Causa: 9 funcoes nasceram sem caminho de busca fixo. Sem ele, quem chama a
-- funcao decide onde o Postgres procura tabela e funcao: um schema plantado na
-- frente do `public` troca o que a funcao enxerga. Em `prune_auth_rate_limits`
-- isso nao e teorico — ela e SECURITY DEFINER, ou seja, roda com os poderes do
-- dono.
--
-- Correcao: as nove passam a fixar `search_path = public, pg_catalog`. Nenhuma
-- usa funcao de extensao (checado uma a uma), entao a lista cobre tudo que elas
-- precisam. Corpo inalterado.

-- --- ab_two_proportion_test ---
CREATE OR REPLACE FUNCTION public.ab_two_proportion_test(_success_a bigint, _total_a bigint, _success_b bigint, _total_b bigint)
 RETURNS TABLE(p_value numeric, lift_pct numeric, is_significant boolean, needed_sample bigint)
 LANGUAGE plpgsql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_rate_a  numeric;
  v_rate_b  numeric;
  v_pooled  numeric;
  v_se      numeric;
  v_z       float8;
  v_p       numeric;
  v_lift    numeric;
  v_needed  bigint;
  v_delta   numeric;
BEGIN
  IF COALESCE(_total_a, 0) = 0 OR COALESCE(_total_b, 0) = 0 THEN
    RETURN QUERY SELECT NULL::numeric, NULL::numeric, false, NULL::bigint;
    RETURN;
  END IF;

  v_rate_a := _success_a::numeric / _total_a;
  v_rate_b := _success_b::numeric / _total_b;
  v_pooled := (_success_a + _success_b)::numeric / (_total_a + _total_b);
  v_delta  := v_rate_b - v_rate_a;
  v_lift   := CASE WHEN v_rate_a > 0 THEN ROUND(100.0 * v_delta / v_rate_a, 2) ELSE NULL END;

  IF v_rate_a = 0 AND v_rate_b = 0 THEN
    RETURN QUERY SELECT 1::numeric, 0::numeric, false, NULL::bigint;
    RETURN;
  END IF;

  v_se := sqrt(
    (v_pooled * (1 - v_pooled)) * (1::numeric / _total_a + 1::numeric / _total_b)
  );

  IF COALESCE(v_se, 0) = 0 THEN
    -- Separacao perfeita (0% vs 100%): z e infinito, p tende a 0.
    v_p := CASE WHEN v_delta = 0 THEN 1::numeric ELSE 0::numeric END;
  ELSE
    v_z := (v_delta / v_se)::float8;
    v_p := public.normal_two_sided_p(v_z);
  END IF;

  -- Amostra necessaria por variante para detectar o efeito observado a 80%
  -- de poder e 95% de confianca (aproximacao para proporcoes parecidas).
  v_needed := CASE
    WHEN v_delta = 0 THEN NULL
    ELSE CEIL(
      15.7 * v_pooled * (1 - v_pooled) / power(v_delta, 2)
    )::bigint
  END;

  RETURN QUERY SELECT v_p, v_lift, (v_p IS NOT NULL AND v_p <= 0.05), v_needed;
END;
$function$;

-- --- compute_sla_backoff ---
CREATE OR REPLACE FUNCTION public.compute_sla_backoff(p_sla_seconds integer, p_attempt integer)
 RETURNS interval
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_base INT;
  v_cap  INT;
  v_attempt INT := GREATEST(COALESCE(p_attempt, 1), 1);
  v_delay INT;
BEGIN
  IF p_sla_seconds IS NULL OR p_sla_seconds <= 60 THEN
    v_base := 2;  v_cap := 30;
  ELSIF p_sla_seconds <= 300 THEN
    v_base := 5;  v_cap := 120;
  ELSE
    v_base := 20; v_cap := 600;
  END IF;

  -- exp backoff: base * 2^(attempt-1), com teto = cap
  v_delay := LEAST(v_cap, v_base * (1 << LEAST(v_attempt - 1, 10)));
  -- jitter determinístico de +/- 20% baseado em attempt
  v_delay := v_delay + ((v_delay / 5) * ((v_attempt % 3) - 1));
  v_delay := GREATEST(v_delay, 1);
  RETURN make_interval(secs => v_delay);
END;
$function$;

-- --- ipc_qualified_threshold ---
CREATE OR REPLACE FUNCTION public.ipc_qualified_threshold()
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT 60::integer;
$function$;

-- --- lixeira_tabela_permitida ---
-- CORRIGIDA (A-045 x R1.5): esta funcao foi copiada do catalogo ANTES de
-- `20261216010000_lixeira_templates_relatorios.sql` e por isso voltou a lista
-- antiga de 8 tabelas, desfazendo a R1.5. Aqui ela mantem as 12 que casam com
-- SOFT_DELETE_TABLE_LIST de src/integrations/supabase/withOrg.ts, agora com o
-- search_path fixo que e o proposito desta migration.
CREATE OR REPLACE FUNCTION public.lixeira_tabela_permitida(_tabela text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks',
    'email_templates','scheduled_reports',
    'teams','message_channels'
  );
$function$;

revoke all on function public.lixeira_tabela_permitida(text) from public;
revoke all on function public.lixeira_tabela_permitida(text) from anon, authenticated;

comment on function public.lixeira_tabela_permitida(text) is
  'Tabelas com lixeira (ADR-008). Precisa casar com SOFT_DELETE_TABLE_LIST de src/integrations/supabase/withOrg.ts: tabela fora daqui nao pode ser listada, restaurada nem expurgada pela Lixeira.';

-- --- mascarar_contato_lusha ---
CREATE OR REPLACE FUNCTION public.mascarar_contato_lusha(_valor text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT CASE
    WHEN _valor IS NULL OR _valor = '' THEN NULL
    WHEN position('@' in _valor) > 1 THEN
      left(_valor, 1) || repeat('*', greatest(position('@' in _valor) - 2, 1)) || substring(_valor from position('@' in _valor))
    ELSE
      repeat('*', greatest(length(_valor) - 4, 0)) || right(_valor, 4)
  END
$function$;

-- --- nba_recommend ---
CREATE OR REPLACE FUNCTION public.nba_recommend(_days_since integer, _win_prob integer, _has_email boolean, _has_phone boolean, _has_linkedin boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_action text;
  v_channel text;
  v_priority integer;
  v_reason text;
BEGIN
  IF _has_email IS NULL AND _has_phone IS NULL AND _has_linkedin IS NULL THEN
    _has_email := false; _has_phone := false; _has_linkedin := false;
  END IF;

  -- Canal: quanto mais quente o deal, mais direto o canal.
  IF coalesce(_win_prob, 0) >= 60 AND coalesce(_has_phone, false) THEN
    v_channel := 'phone';
  ELSIF coalesce(_has_email, false) THEN
    v_channel := 'email';
  ELSIF coalesce(_has_linkedin, false) THEN
    v_channel := 'linkedin';
  ELSIF coalesce(_has_phone, false) THEN
    v_channel := 'phone';
  ELSE
    v_channel := 'email';
  END IF;

  -- Acao: ordenada por urgencia (tempo parado) e depois por temperatura.
  IF _days_since IS NULL THEN
    v_action := 'reengage';
    v_reason := 'Deal sem nenhuma atividade registrada - iniciar contato';
  ELSIF _days_since >= 21 THEN
    v_action := 'reengage';
    v_reason := format('Sem contato ha %s dias - risco alto de esfriar', _days_since);
  ELSIF coalesce(_win_prob, 0) >= 75 AND _days_since <= 7 THEN
    v_action := 'close';
    v_reason := format('Probabilidade de ganho em %s%% e contato recente - pedir fechamento', coalesce(_win_prob, 0));
  ELSIF coalesce(_win_prob, 0) >= 60 THEN
    v_action := 'proposal';
    v_reason := format('Probabilidade de ganho em %s%% - enviar/retomar proposta', coalesce(_win_prob, 0));
  ELSIF _days_since >= 10 THEN
    v_action := 'follow_up';
    v_reason := format('Sem contato ha %s dias - retomar conversa', _days_since);
  ELSIF v_channel = 'phone' THEN
    v_action := 'call';
    v_reason := 'Contato engajado com telefone disponivel - ligar';
  ELSE
    v_action := 'email';
    v_reason := 'Manter cadencia com mensagem personalizada';
  END IF;

  -- Prioridade: tempo parado domina, temperatura pondera.
  v_priority := least(100, greatest(0,
      coalesce(_days_since, 30) * 2 + coalesce(_win_prob, 0) / 2
  ));

  RETURN jsonb_build_object(
    'action_type', v_action,
    'channel', v_channel,
    'priority', v_priority,
    'reason', v_reason
  );
END;
$function$;

-- --- normal_two_sided_p ---
CREATE OR REPLACE FUNCTION public.normal_two_sided_p(_z double precision)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT CASE
    WHEN _z IS NULL THEN NULL
    WHEN abs(_z) = 0 THEN 1::numeric
    ELSE ROUND(
      LEAST(GREATEST(
        power(
          1
          + 0.196854  * abs(_z)
          + 0.115194  * power(abs(_z), 2)
          + 0.000344  * power(abs(_z), 3)
          + 0.019527  * power(abs(_z), 4),
          -4
        ),
        0::float8
      ), 1::float8)::numeric,
      6
    )
  END;
$function$;

-- --- prevent_workflow_run_events_update ---
CREATE OR REPLACE FUNCTION public.prevent_workflow_run_events_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
begin
  raise exception 'workflow_run_events e append-only: UPDATE nao permitido (run %)', old.run_id
    using errcode = '42501';
end;
$function$;

-- --- prune_auth_rate_limits ---
CREATE OR REPLACE FUNCTION public.prune_auth_rate_limits()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
BEGIN
    DELETE FROM public.auth_rate_limits WHERE last_attempt < now() - INTERVAL '24 hours';
END;
$function$;

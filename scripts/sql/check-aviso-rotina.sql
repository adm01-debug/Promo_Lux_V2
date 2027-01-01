-- E132 (A-148, A-144): o aviso de rotina com erro aponta a rotina certa e cobre
-- 404, tempo esgotado e rotina SQL que falhou. Termina em ROLLBACK: nenhum
-- pedido HTTP sai (a fila do pg_net so e lida depois do commit).
BEGIN;

DO $guarda$
DECLARE
  _admin uuid := gen_random_uuid();
  _org uuid;
  _edge bigint;
  _sql bigint;
  _pedido bigint;
  _n integer;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (_admin, 'e132-' || _admin || '@teste.local');
  INSERT INTO public.user_roles (user_id, role) VALUES (_admin, 'admin') ON CONFLICT DO NOTHING;
  INSERT INTO public.organizations (name, slug, owner_id)
  VALUES ('Guard E132', 'guard-e132-' || _admin, _admin) RETURNING id INTO _org;
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (_org, _admin, 'admin') ON CONFLICT DO NOTHING;
  -- Cenario "nenhuma empresa ligou o alerta".
  UPDATE public.api_latency_alert_settings SET enabled = false;

  IF NOT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'SUPABASE_URL') THEN
    PERFORM vault.create_secret('http://127.0.0.1:1', 'SUPABASE_URL', 'teste');
  END IF;

  -- chamar_edge guarda o pedido com o nome de quem chamou.
  _pedido := public.chamar_edge('guard-e132-edge', cabecalhos := '{}'::jsonb);
  IF NOT EXISTS (SELECT 1 FROM public.cron_http_pedidos
                  WHERE request_id = _pedido AND jobname = 'guard-e132-edge') THEN
    RAISE EXCEPTION 'FALHOU E132a: chamar_edge nao registrou o pedido';
  END IF;

  _edge := cron.schedule('guard-e132-http', '0 0 1 1 *', 'select 1');
  _sql := cron.schedule('guard-e132-sql', '0 0 1 1 *', 'select 1/0');
  UPDATE public.cron_http_pedidos SET jobid = _edge, jobname = 'guard-e132-http'
   WHERE request_id = _pedido;

  INSERT INTO cron.job_run_details (jobid, runid, status, start_time, end_time)
  VALUES (_sql, 913200001, 'failed', now(), now()),
         (_edge, 913200002, 'succeeded', now(), now());

  INSERT INTO net._http_response (id, status_code, timed_out, created)
  VALUES (_pedido, 404, false, now()), (-132, NULL, true, now());

  PERFORM public.archive_cron_http_results();
  PERFORM public.archive_cron_http_results();

  IF NOT EXISTS (SELECT 1 FROM public.cron_http_archive
                  WHERE response_id = _pedido AND jobid = _edge AND jobname = 'guard-e132-http') THEN
    RAISE EXCEPTION 'FALHOU E132b: resposta nao foi ligada pelo numero do pedido';
  END IF;
  -- Sem pedido registrado e sem net.http_ no comando: nenhuma rotina e acusada.
  IF NOT EXISTS (SELECT 1 FROM public.cron_http_archive
                  WHERE response_id = -132 AND jobid IS NULL) THEN
    RAISE EXCEPTION 'FALHOU E132c: resposta sem pedido ligada por horario a rotina errada';
  END IF;

  SELECT count(*) INTO _n FROM public.notifications
   WHERE user_id = _admin AND metadata->>'kind' = 'cron_http_error'
     AND metadata->>'jobname' = 'guard-e132-http' AND message LIKE '%HTTP 404%';
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E132d: 404 gerou % aviso(s), esperado 1', _n;
  END IF;

  SELECT count(*) INTO _n FROM public.notifications
   WHERE user_id = _admin AND metadata->>'kind' = 'cron_http_error'
     AND metadata->>'jobname' IS NULL AND message LIKE '%timeout%';
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E132e: tempo esgotado gerou % aviso(s), esperado 1', _n;
  END IF;

  SELECT count(*) INTO _n FROM public.notifications
   WHERE user_id = _admin AND metadata->>'kind' = 'cron_run_failed'
     AND metadata->>'jobname' = 'guard-e132-sql';
  IF _n <> 1 THEN
    RAISE EXCEPTION 'FALHOU E132f: rotina SQL com erro gerou % aviso(s), esperado 1', _n;
  END IF;

  RAISE NOTICE 'OK: aviso de rotina com erro aponta a rotina certa';
END;
$guarda$;

ROLLBACK;

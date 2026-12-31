CREATE OR REPLACE FUNCTION public.chamar_edge(nome text, corpo jsonb DEFAULT '{}'::jsonb, cabecalhos jsonb DEFAULT NULL::jsonb, timeout_milliseconds integer DEFAULT 5000, metodo text DEFAULT 'POST'::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_base text;
  v_url  text;
  v_cabecalhos jsonb := cabecalhos;
  v_pedido bigint;
  v_jobid bigint;
  v_jobname text;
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
    v_pedido := net.http_get(url := v_url, headers := v_cabecalhos, timeout_milliseconds := timeout_milliseconds);
  else
    v_pedido := net.http_post(url := v_url, body := corpo, headers := v_cabecalhos, timeout_milliseconds := timeout_milliseconds);
  end if;

  -- O registro do pedido nunca pode impedir a rotina de chamar a funcao.
  begin
    -- Dentro do pg_cron, current_query() e o comando da propria rotina.
    select j.jobid, j.jobname into v_jobid, v_jobname
      from cron.job j
     where j.command = current_query()
     order by j.active desc, j.jobid
     limit 1;

    insert into public.cron_http_pedidos (request_id, jobid, jobname)
    values (v_pedido, v_jobid, coalesce(v_jobname, nome))
    on conflict (request_id) do update
      set jobid = excluded.jobid, jobname = excluded.jobname, created_at = now();
  exception when others then
    raise warning 'chamar_edge: pedido % sem registro (%)', v_pedido, sqlerrm;
  end;

  return v_pedido;
end
$function$

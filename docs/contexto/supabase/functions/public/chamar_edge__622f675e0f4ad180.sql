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
$function$

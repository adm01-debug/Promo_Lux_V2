-- A-141 (E131): o endereco das edge functions passa a vir do Vault, nao do texto
-- das rotinas.
--
-- Causa: as rotinas do pg_cron foram criadas com o endereco da producao escrito no
-- comando. Qualquer copia do banco (replay, preview, restauracao) chamaria a producao.
--
-- public.chamar_edge() le o segredo SUPABASE_URL do Vault. Sem o segredo ela nao faz
-- nada (devolve null), entao uma copia sem o segredo nao chama ninguem.
-- A migration 20261227134013 troca as rotinas para usar a funcao.

create or replace function public.chamar_edge(
  nome text,
  corpo jsonb default '{}'::jsonb,
  cabecalhos jsonb default null,  -- null = chave de servico do Vault
  timeout_milliseconds integer default 5000,
  metodo text default 'POST'      -- 'GET' ignora o corpo
)
returns bigint
language plpgsql
set search_path = ''
as $fn$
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
$fn$;

comment on function public.chamar_edge(text, jsonb, jsonb, integer, text) is
  'Unico caminho das rotinas agendadas ate as edge functions. Endereco vem do segredo SUPABASE_URL do Vault; sem ele nao chama nada. So o dono do banco executa.';

-- Manda a chave de servico: nenhum papel da API pode executar.
revoke all on function public.chamar_edge(text, jsonb, jsonb, integer, text)
  from public, anon, authenticated, service_role;

-- Grava o endereco DESTE projeto no Vault, sem escrever endereco no repositorio.
-- So grava onde a chave de servico ja foi cadastrada a mao (producao): banco criado
-- das migrations nao tem a chave e fica sem endereco.
do $endereco$
declare
  v_chave text;
  v_parte text;
  v_ref   text;
  v_base  text;
  v_das_rotinas text[];
begin
  if to_regclass('vault.decrypted_secrets') is null then
    return;
  end if;
  if exists (select 1 from vault.decrypted_secrets where name = 'SUPABASE_URL') then
    return;
  end if;
  select decrypted_secret into v_chave
    from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY';
  if v_chave is null then
    raise notice 'sem chave de servico no Vault: endereco nao gravado, rotinas nao chamam edge function';
    return;
  end if;

  -- A chave no formato JWT traz o identificador do proprio projeto.
  begin
    v_parte := translate(split_part(v_chave, '.', 2), '-_', '+/');
    v_ref := convert_from(decode(rpad(v_parte, (length(v_parte) + 3) / 4 * 4, '='), 'base64'), 'utf8')::jsonb ->> 'ref';
  exception when others then
    v_ref := null;
  end;

  if v_ref ~ '^[a-z0-9]{20}$' then
    v_base := format('https://%s.supabase.co', v_ref);
  elsif to_regclass('cron.job') is not null then
    -- Chave em outro formato: usa o endereco que as rotinas ja chamam hoje, se for um so.
    select array_agg(distinct m[1]) into v_das_rotinas
      from cron.job j,
           regexp_matches(j.command, '(https://[a-z0-9]+\.supabase\.co)/functions/v1/', 'g') as m;
    if cardinality(v_das_rotinas) = 1 then
      v_base := v_das_rotinas[1];
    end if;
  end if;

  -- Sem endereco determinado nao grava; a 20261227134013 aborta se houver rotina para trocar.
  if v_base is not null then
    perform vault.create_secret(v_base, 'SUPABASE_URL', 'Endereco deste projeto, usado por public.chamar_edge');
  end if;
end
$endereco$;

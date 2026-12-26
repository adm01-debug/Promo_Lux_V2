-- A-141 (E131): as rotinas que chamam edge function passam a usar public.chamar_edge.
--
-- Troca so o comando (cron.alter_job): nome, horario e ativo/pausado ficam como estao.
-- Cabecalhos, corpo e prazo de cada chamada sao os mesmos de antes. A troca parte do
-- comando que esta no banco, entao alcanca tambem rotina criada ou ajustada a mao.
-- Se algo nao for reconhecido, a migration inteira aborta e nenhuma rotina muda.

do $rotinas$
declare
  -- inicio do literal "'https://<projeto>.supabase.co/functions/v1/"
  c_url constant text := '''https://[a-z0-9]+\.supabase\.co/functions/v1/';
  c_fixo constant text := '\.supabase\.co/functions/v1/';
  r record;
  v_cmd text;
  v_antes int;
  v_depois int;
begin
  if to_regclass('cron.job') is null then
    return;
  end if;

  select count(*) into v_antes from cron.job where command ~* c_fixo;
  raise notice 'rotinas com endereco fixo antes: %', v_antes;
  if v_antes = 0 then
    return;
  end if;

  -- Banco com chave de servico (producao) e sem endereco: trocar pararia todas as rotinas.
  if to_regclass('vault.decrypted_secrets') is not null
     and exists (select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
     and not exists (select 1 from vault.decrypted_secrets where name = 'SUPABASE_URL') then
    raise exception 'Vault sem SUPABASE_URL: grave o endereco deste projeto antes de trocar as rotinas';
  end if;

  for r in select jobid, jobname, command from cron.job where command ~* c_fixo order by jobid loop
    v_cmd := regexp_replace(r.command, 'net\.http_post\s*\(\s*url\s*:=\s*' || c_url,
                            'public.chamar_edge(nome := ''', 'gi');
    v_cmd := regexp_replace(v_cmd, 'net\.http_get\s*\(\s*url\s*:=\s*' || c_url,
                            'public.chamar_edge(metodo := ''GET'', nome := ''', 'gi');
    v_cmd := regexp_replace(v_cmd, '\mheaders\s*:=', 'cabecalhos :=', 'gi');
    v_cmd := regexp_replace(v_cmd, '\mbody\s*:=', 'corpo :=', 'gi');

    -- Sem cabecalhos a funcao mandaria a chave de servico onde antes nao ia.
    if v_cmd ~* '\.supabase\.co|net\.http_' or v_cmd !~* 'cabecalhos\s*:=' then
      raise exception 'rotina % tem chamada que a troca automatica nao reconhece', r.jobname;
    end if;

    perform cron.alter_job(r.jobid, command := v_cmd);
    raise notice 'rotina % passou a usar chamar_edge', r.jobname;
  end loop;

  select count(*) into v_depois from cron.job where command ~* c_fixo;
  raise notice 'rotinas com endereco fixo depois: %', v_depois;
  if v_depois <> 0 then
    raise exception '% rotina(s) ainda com endereco fixo', v_depois;
  end if;
end
$rotinas$;

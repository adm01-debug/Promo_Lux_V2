-- Prova da porta indicadores-360 do Promo_Lux_V2 (E325).
-- Roda em Postgres DESCARTAVEL, nunca em producao:
--
--   psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/indicadores_360_lux.sql
--
-- Tudo roda dentro de uma transacao com ROLLBACK no fim: nao deixa residuo.
-- A porta aceita chamada SEM LOGIN de proposito (chave por hash): o teste prova
-- que sem chave, com chave errada e com chave revogada a chamada e recusada.
\set ON_ERROR_STOP on
begin;

-- Chave de teste em claro; a tabela guarda so o hash sha256.
insert into public.indicadores_360_chaves (nome, chave_hash, ativo) values
  ('teste-valida',   encode(extensions.digest('chave-valida-teste', 'sha256'), 'hex'), true),
  ('teste-revogada', encode(extensions.digest('chave-revogada-teste', 'sha256'), 'hex'), false);

-- 1. sem chave (NULL) -> recusado (42501)
do $$
begin
  begin
    perform public.indicadores_360_lux(NULL);
    raise exception 'FALHOU C1: sem chave foi aceito';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.indicadores_360_lux('');
    raise exception 'FALHOU C1b: chave vazia foi aceita';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- 2. chave errada -> recusada (42501)
do $$
begin
  begin
    perform public.indicadores_360_lux('chave-errada-qualquer');
    raise exception 'FALHOU C2: chave errada foi aceita';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- 3. chave revogada (ativo=false) -> recusada (42501)
do $$
begin
  begin
    perform public.indicadores_360_lux('chave-revogada-teste');
    raise exception 'FALHOU C3: chave revogada foi aceita';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- 4. chave valida -> aceita e devolve o envelope do contrato
do $$
declare r jsonb;
begin
  r := public.indicadores_360_lux('chave-valida-teste');
  if r->>'contrato_versao' is distinct from '1' then
    raise exception 'FALHOU C4: contrato_versao = %', r->>'contrato_versao';
  end if;
  if r->>'fonte' is distinct from 'lux' then
    raise exception 'FALHOU C4: fonte = %', r->>'fonte';
  end if;
  if r->>'data_de_estreia' is distinct from '2027-01-05' then
    raise exception 'FALHOU C4: data_de_estreia = %', r->>'data_de_estreia';
  end if;
  if r->>'sinal_de_vida' is null or r->>'gerado_em' is null then
    raise exception 'FALHOU C4: envelope sem gerado_em/sinal_de_vida';
  end if;
  -- Antes da estreia (hoje < 2027-01-05) os itens vem vazios.
  if jsonb_typeof(r->'itens') is distinct from 'array' then
    raise exception 'FALHOU C4: itens nao e lista';
  end if;
end $$;

-- 5. revogar a chave valida depois de emitida -> recusada
update public.indicadores_360_chaves set ativo = false where nome = 'teste-valida';
do $$
begin
  begin
    perform public.indicadores_360_lux('chave-valida-teste');
    raise exception 'FALHOU C5: chave revogada depois foi aceita';
  exception when insufficient_privilege then
    null;
  end;
end $$;

rollback;

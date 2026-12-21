-- Resgatado de volume Docker orfao (esquema b2f33feb8967); NAO e migration.
-- Itens: FUNCTION:seed_sem_lock
-- Bancos de origem (exemplos): f3467a225346/postgres (+0)

CREATE FUNCTION public.seed_sem_lock(_user_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
declare v_org uuid := '33333333-3333-3333-3333-333333333333';
begin
  if exists (select 1 from public.deal_stages where organization_id = v_org) then return; end if;
  insert into public.deal_stages (organization_id, user_id, name, color, position, probability, type)
  select v_org, _user_id, t.nome, t.cor, t.pos, t.prob, t.tipo
    from (values ('Lead','#94A3B8',0,10,'open'),('Qualificado','#3B82F6',1,25,'open'),('Proposta','#A855F7',2,50,'open'),
                ('Negociação','#F59E0B',3,75,'open'),('Ganho','#10B981',4,100,'won'),('Perdido','#EF4444',5,0,'lost'))
      as t(nome,cor,pos,prob,tipo)
  on conflict do nothing;
end; $$;

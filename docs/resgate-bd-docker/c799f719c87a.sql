-- Resgatado de volume Docker orfao (esquema c799f719c87a); NAO e migration.
-- Itens: FUNCTION:prova_ro
-- Bancos de origem (exemplos): 033f0b7d2600/postgres (+0)

CREATE FUNCTION public.prova_ro() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  set transaction read only;
  delete from vitima;
end $$;

-- =============================================================================
-- A-020 (E025) — a restricao por IP compara IPv6 como endereco, nao como texto
-- =============================================================================
-- `ip_in_cidr` fazia a conta de rede so' para IPv4. Com IPv6, comparava o comeco
-- do texto (`starts_with` com a parte antes da `/`). Medido no Postgres
-- descartavel com o corpo anterior:
--   * liberava endereco de fora: '2001:db8::1234' passava na regra
--     '2001:db8::1/128' (um unico endereco);
--   * barrava endereco de dentro: '2001:db8:ffff::1' nao passava em
--     '2001:db8::/32';
--   * a mesma regra escrita por extenso ('2001:0db8:0000::0001') nao casava.
--
-- Agora as duas familias usam o tipo `inet`. Entrada invalida (endereco ou
-- bloco) devolve false, como ja acontecia no IPv4. O endereco testado nao pode
-- trazer `/`: quem chega e' um endereco, nunca um bloco.
--
-- A CHECK `ip_allowlist_cidr_format` aceita regra IPv6 malformada
-- ('2001:db8:1:2:/64', '2804:14c:5bb1:8000/64', '2001:db8::/032'). Pela
-- comparacao de texto algumas casavam; como `inet` nao casam nunca, e uma regra
-- assim, sozinha e com a restricao ligada, tranca o proprio admin do lado de
-- fora. `ip_allowlist_cidr_inet` passa a recusa-las na gravacao. NOT VALID: nao
-- revalida linha antiga (o retrato de producao tem 0), entao a migration nao
-- falha por dado existente.
--
-- Mesma assinatura: CREATE OR REPLACE preserva os privilegios. Nao liga a
-- restricao em nenhuma organizacao.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.ip_in_cidr(_ip text, _cidr text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $function$
BEGIN
  IF _ip IS NULL OR _cidr IS NULL OR position('/' in _ip) > 0 THEN
    RETURN false;
  END IF;
  -- `<<=`: dentro do bloco ou igual. Sem `/` no bloco, vale o endereco exato.
  RETURN _ip::inet <<= _cidr::inet;
EXCEPTION WHEN data_exception THEN
  RETURN false;
END;
$function$;

ALTER TABLE public.ip_allowlist DROP CONSTRAINT IF EXISTS ip_allowlist_cidr_inet;
ALTER TABLE public.ip_allowlist
  ADD CONSTRAINT ip_allowlist_cidr_inet CHECK (cidr::inet IS NOT NULL) NOT VALID;

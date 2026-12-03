CREATE OR REPLACE FUNCTION public.pii_apply_category(_value text, _category text, _action text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  _pat text;
  _v text := coalesce(_value, '');
  _m text;
  _acc text;
  _rest text;
  _idx int;
BEGIN
  IF _v = '' OR _category IS NULL THEN
    RETURN _v;
  END IF;

  _pat := public.pii_regex(_category);
  IF _pat IS NULL THEN
    RETURN _v;
  END IF;

  -- hash: cada ocorrencia e substituida pelo hash da propria ocorrencia.
  -- regexp_replace nao aceita funcao no replacement, por isso o loop manual.
  -- O grupo externo garante que substring() devolva o match inteiro mesmo
  -- quando o padrao da categoria tem grupos internos (email tem).
  IF _action = 'hash' THEN
    _acc := '';
    _rest := _v;
    LOOP
      _m := substring(_rest from '(' || _pat || ')');
      EXIT WHEN _m IS NULL OR _m = '';
      _idx := position(_m in _rest);
      EXIT WHEN _idx = 0;
      _acc := _acc || substring(_rest from 1 for _idx - 1) || public.pii_hash(_m);
      _rest := substring(_rest from _idx + length(_m));
    END LOOP;
    RETURN _acc || _rest;
  END IF;

  IF _action = 'redact' THEN
    RETURN regexp_replace(_v, _pat, '[' || upper(_category) || '_REDACTED]', 'gi');
  END IF;

  -- mask: preserva a parte menos identificadora de cada categoria
  RETURN CASE _category
    WHEN 'email' THEN regexp_replace(_v, _pat, '***@\1', 'gi')
    WHEN 'cpf' THEN regexp_replace(_v, _pat, '***.***.***-' || '**', 'g')
    WHEN 'cnpj' THEN regexp_replace(_v, _pat, '**.***.***/****-' || '**', 'g')
    WHEN 'phone' THEN regexp_replace(_v, _pat, '(**) *****-**', 'g')
    WHEN 'credit_card' THEN regexp_replace(_v, _pat, '**** **** **** ****', 'g')
    ELSE regexp_replace(_v, _pat, '[' || upper(_category) || '_MASKED]', 'gi')
  END;
END;
$function$

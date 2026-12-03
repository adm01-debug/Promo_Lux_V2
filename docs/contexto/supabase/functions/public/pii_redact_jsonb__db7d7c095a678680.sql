CREATE OR REPLACE FUNCTION public._pii_redact_jsonb(_org_id uuid, _data jsonb, _depth integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _out jsonb;
  _k text;
  _v jsonb;
  _lower text;
BEGIN
  IF _data IS NULL OR _depth > 8 THEN
    RETURN _data;
  END IF;

  CASE jsonb_typeof(_data)
    WHEN 'string' THEN
      RETURN to_jsonb(public.pii_redact_text(_org_id, _data #>> '{}'));

    WHEN 'array' THEN
      SELECT coalesce(jsonb_agg(public._pii_redact_jsonb(_org_id, elem, _depth + 1)), '[]'::jsonb)
        INTO _out
      FROM jsonb_array_elements(_data) AS elem;
      RETURN _out;

    WHEN 'object' THEN
      _out := '{}'::jsonb;
      FOR _k, _v IN SELECT key, value FROM jsonb_each(_data) LOOP
        _lower := lower(_k);
        IF _lower IN ('cpf', 'cnpj', 'credit_card', 'card_number', 'password', 'token',
                      'access_token', 'refresh_token', 'api_key', 'secret')
           AND jsonb_typeof(_v) = 'string' THEN
          _out := _out || jsonb_build_object(
            _k,
            public.pii_apply_category(_v #>> '{}', CASE
              WHEN _lower = 'cpf' THEN 'cpf'
              WHEN _lower = 'cnpj' THEN 'cnpj'
              WHEN _lower IN ('credit_card', 'card_number') THEN 'credit_card'
              ELSE 'secret'
            END, 'redact')
          );
        ELSIF _lower = 'email' AND jsonb_typeof(_v) = 'string' THEN
          _out := _out || jsonb_build_object(_k, public.pii_apply_category(_v #>> '{}', 'email', 'mask'));
        ELSIF _lower IN ('phone', 'phone_raw', 'phone_formatted') AND jsonb_typeof(_v) = 'string' THEN
          _out := _out || jsonb_build_object(_k, public.pii_apply_category(_v #>> '{}', 'phone', 'mask'));
        ELSE
          _out := _out || jsonb_build_object(_k, public._pii_redact_jsonb(_org_id, _v, _depth + 1));
        END IF;
      END LOOP;
      RETURN _out;

    ELSE
      RETURN _data;
  END CASE;
END;
$function$

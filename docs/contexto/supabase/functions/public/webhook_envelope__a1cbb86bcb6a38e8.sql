CREATE OR REPLACE FUNCTION public.webhook_envelope(_contract_version text, _delivery_id uuid, _event text, _data jsonb, _organization_id uuid, _occurred_at timestamp with time zone)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN coalesce(lower(btrim(_contract_version)), 'v1') = 'v2' THEN
      jsonb_build_object(
        'contract_version', 'v2',
        'id',               _delivery_id,
        'type',             _event,
        'occurred_at',      _occurred_at,
        'organization_id',  _organization_id,
        'data',             _data
      )
    ELSE
      jsonb_build_object(
        'event',     _event,
        'data',      _data,
        'timestamp', _occurred_at
      )
  END;
$function$

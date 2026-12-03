CREATE OR REPLACE FUNCTION public.consume_warmup_slot(_campaign_id uuid, _count integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if _count is null or _count <= 0 then
    return;
  end if;
  update public.campaign_warmup_state
     set emails_sent_today = emails_sent_today + _count
   where campaign_id = _campaign_id;
end;
$function$

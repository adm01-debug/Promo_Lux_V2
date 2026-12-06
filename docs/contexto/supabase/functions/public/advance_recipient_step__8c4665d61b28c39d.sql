CREATE OR REPLACE FUNCTION public.advance_recipient_step(_recipient_id uuid, _next_step integer, _next_action_at timestamp with time zone, _completed boolean, _error text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.campaign_recipients
     SET current_step = _next_step,
         next_action_at = _next_action_at,
         sequence_completed_at = CASE WHEN _completed THEN now() ELSE sequence_completed_at END,
         last_step_error = _error,
         status = CASE
           WHEN _completed THEN status
           WHEN status IN ('pending', 'queued', 'sent', 'failed') THEN 'queued'
           ELSE status
         END,
         updated_at = now()
   WHERE id = _recipient_id;
END;
$function$

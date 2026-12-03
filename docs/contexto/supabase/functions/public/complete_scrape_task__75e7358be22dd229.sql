CREATE OR REPLACE FUNCTION public.complete_scrape_task(_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Somente o worker do sistema pode concluir tarefas'; END IF;
  UPDATE public.scrape_queue SET status = 'succeeded', locked_at = NULL, locked_by = NULL, last_error = NULL, updated_at = now() WHERE id = _id;
END;
$function$

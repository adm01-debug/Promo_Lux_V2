CREATE OR REPLACE FUNCTION public.create_default_deal_stages(_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND (auth.uid() IS NULL OR _user_id IS DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado: só é permitido criar etapas para o próprio usuário';
  END IF;
  IF EXISTS (SELECT 1 FROM public.deal_stages WHERE user_id = _user_id) THEN
    RETURN;
  END IF;
  INSERT INTO public.deal_stages (user_id, name, color, position, probability, type) VALUES
    (_user_id, 'Lead', '#94A3B8', 0, 10, 'open'),
    (_user_id, 'Qualificado', '#3B82F6', 1, 25, 'open'),
    (_user_id, 'Proposta', '#A855F7', 2, 50, 'open'),
    (_user_id, 'Negociação', '#F59E0B', 3, 75, 'open'),
    (_user_id, 'Ganho', '#10B981', 4, 100, 'won'),
    (_user_id, 'Perdido', '#EF4444', 5, 0, 'lost');
END;
$function$

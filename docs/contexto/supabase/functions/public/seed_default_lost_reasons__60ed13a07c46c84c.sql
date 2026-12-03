CREATE OR REPLACE FUNCTION public.seed_default_lost_reasons(_org_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_inserted integer := 0;
BEGIN
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'org_id obrigatorio';
  END IF;
  IF NOT public.is_org_member(_org_id, auth.uid()) THEN
    RAISE EXCEPTION 'sem permissao na organizacao';
  END IF;

  INSERT INTO public.deal_lost_reasons (organization_id, user_id, label, category, position)
  SELECT _org_id, auth.uid(), v.label, v.category, v.pos
  FROM (VALUES
    ('Preço acima do orçamento', 'price', 0),
    ('Concorrente escolhido', 'competitor', 1),
    ('Timing inadequado', 'timing', 2),
    ('Sem orçamento no momento', 'no_budget', 3),
    ('Fora do perfil ideal (ICP)', 'no_fit', 4),
    ('Sem resposta do contato', 'no_response', 5),
    ('Decisão interna contrária', 'internal', 6),
    ('Outro', 'other', 7)
  ) AS v(label, category, pos)
  ON CONFLICT (organization_id, label) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$function$

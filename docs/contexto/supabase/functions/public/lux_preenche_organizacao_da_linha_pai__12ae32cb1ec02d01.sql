CREATE OR REPLACE FUNCTION public.lux_preenche_organizacao_da_linha_pai()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_org    uuid;
  v_pai_id uuid;
BEGIN
  IF NEW.organization_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- 1o: empresa do usuario logado (mesma regra do default).
  NEW.organization_id := public.default_org_for_current_user();
  IF NEW.organization_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- 2o: empresa da linha-pai (cron, service_role, API publica).
  -- O pai e o esquema vem por TG_ARGV para a funcao nao citar coluna que so
  -- existe em uma das tabelas (o record NEW estoura nas outras).
  IF array_length(TG_ARGV, 1) >= 3 THEN
    v_pai_id := (to_jsonb(NEW) ->> TG_ARGV[0])::uuid;
    IF v_pai_id IS NOT NULL THEN
      EXECUTE format('SELECT %I.organization_id FROM %I.%I %I WHERE %I.id = $1',
                     'pai', TG_ARGV[1], TG_ARGV[2], 'pai', 'pai')
        INTO v_org USING v_pai_id;
    END IF;
  END IF;

  NEW.organization_id := v_org;
  RETURN NEW;
END;
$function$

CREATE OR REPLACE FUNCTION public.campaigns_status_transicao_valida()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_de text := OLD.status::text;
  v_para text := NEW.status::text;
  v_ok boolean;
BEGIN
  -- Sem mudanca de status, nada a validar.
  IF v_de IS NOT DISTINCT FROM v_para THEN
    RETURN NEW;
  END IF;

  -- "archived" e' sempre permitido (sair da lista nao redispara nada).
  IF v_para = 'archived' THEN
    RETURN NEW;
  END IF;

  v_ok := CASE v_de
    WHEN 'draft'     THEN v_para IN ('active')
    WHEN 'paused'    THEN v_para IN ('active')
    WHEN 'active'    THEN v_para IN ('paused', 'completed')
    WHEN 'completed' THEN false
    WHEN 'archived'  THEN false
    -- Valor desconhecido (heranca): nao bloqueia correcao manual.
    ELSE true
  END;

  IF NOT v_ok THEN
    RAISE EXCEPTION
      'transicao_invalida: campanha em % nao pode ir para %. Para disparar de novo, duplique a campanha.',
      v_de, v_para
      USING ERRCODE = 'check_violation',
            HINT = 'Campanha concluida e terminal; duplique a campanha para redisparar.';
  END IF;

  RETURN NEW;
END;
$function$

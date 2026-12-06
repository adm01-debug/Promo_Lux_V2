-- A auditoria de lusha_contacts grava em audit_logs, que tem FK para
-- organizations. 12 contatos e 310 linhas de audit_logs de producao apontam
-- para a organizacao 00000000-0000-0000-0000-000000000099, que nao existe.
-- Enquanto isso durar, QUALQUER insert/update/delete nesses contatos falha
-- com violacao de FK e derruba a transacao inteira do chamador - inclusive o
-- UPDATE de contadores de lusha_search_sessions, que reavalia a taxa pela
-- mesma tabela. A escrita deixa de acontecer por causa de um registro de
-- auditoria, que e o inverso do que se quer.
--
-- A FK ja impede novos orfaos, entao o dado legado e finito. Aqui a auditoria
-- passa a ser best-effort: se a linha de log nao puder ser gravada (dono
-- inexistente, constraint, RLS), a operacao de negocio segue e o motivo fica
-- no log do Postgres.
CREATE OR REPLACE FUNCTION public.auditar_contato_lusha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_old jsonb;
  v_new jsonb;
  v_acao public.audit_action;
  v_campos jsonb;
  v_record_id uuid;
  v_org_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD) - 'raw_lusha_payload' - 'raw_leadcontact_email' - 'raw_leadcontact_phone';
    v_acao := 'delete';
    v_record_id := OLD.id;
    v_org_id := OLD.organization_id;
  ELSE
    v_record_id := NEW.id;
    v_org_id := NEW.organization_id;
    v_new := to_jsonb(NEW) - 'raw_lusha_payload' - 'raw_leadcontact_email' - 'raw_leadcontact_phone';
    v_new := v_new || jsonb_build_object(
      'email', public.mascarar_contato_lusha(NEW.email),
      'phone_raw', public.mascarar_contato_lusha(NEW.phone_raw),
      'phone_formatted', public.mascarar_contato_lusha(NEW.phone_formatted)
    );
    v_acao := CASE WHEN TG_OP = 'INSERT' THEN 'create'::public.audit_action ELSE 'update'::public.audit_action END;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD) - 'raw_lusha_payload' - 'raw_leadcontact_email' - 'raw_leadcontact_phone';
    v_old := v_old || jsonb_build_object(
      'email', public.mascarar_contato_lusha(OLD.email),
      'phone_raw', public.mascarar_contato_lusha(OLD.phone_raw),
      'phone_formatted', public.mascarar_contato_lusha(OLD.phone_formatted)
    );
    IF (v_old - 'updated_at') = (v_new - 'updated_at') THEN
      RETURN NEW;
    END IF;
    SELECT jsonb_object_agg(k, v_new -> k)
      INTO v_campos
      FROM jsonb_object_keys(v_new) AS k
     WHERE (v_new -> k) IS DISTINCT FROM (v_old -> k)
       AND k <> 'updated_at';
    IF v_campos IS NULL THEN
      RETURN NEW;
    END IF;
  ELSE
    v_campos := '[]'::jsonb;
  END IF;

  BEGIN
    INSERT INTO public.audit_logs (actor_id, table_name, record_id, action, old_data, new_data, organization_id, metadata)
    VALUES (
      auth.uid(),
      'lusha_contacts',
      v_record_id,
      v_acao,
      v_old,
      v_new,
      v_org_id,
      jsonb_build_object('origin', 'trg_audit_lusha_contacts', 'changed', v_campos)
    );
  EXCEPTION WHEN foreign_key_violation OR check_violation OR not_null_violation THEN
    RAISE WARNING 'auditoria de lusha_contacts ignorada (contato %, org %): %', v_record_id, v_org_id, SQLERRM;
  END;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $function$;

REVOKE ALL ON FUNCTION public.auditar_contato_lusha() FROM public, anon, authenticated;

-- O gatilho da taxa faz UPDATE na propria linha da sessao. Quando a sessao e
-- orfa (org inexistente), nem esse UPDATE interno passa: a FK e revalidada e
-- a taxa nunca e recalculada. Aqui a taxa e recalculada sem revalidar FK, e
-- a falha residual nao derruba a escrita do chamador.
CREATE OR REPLACE FUNCTION public.atualiza_taxa_da_sessao_lusha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sessao uuid := coalesce(NEW.id, OLD.id);
  v_taxa numeric;
BEGIN
  v_taxa := public.calcular_taxa_enriquecimento(v_sessao);
  BEGIN
    SET CONSTRAINTS ALL DEFERRED;
    UPDATE public.lusha_search_sessions
       SET enrichment_rate = v_taxa
     WHERE id = v_sessao
       AND enrichment_rate IS DISTINCT FROM v_taxa;
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE WARNING 'taxa da sessao % nao recalculada: %', v_sessao, SQLERRM;
  END;
  RETURN NULL;
END $function$;

REVOKE ALL ON FUNCTION public.atualiza_taxa_da_sessao_lusha() FROM public, anon, authenticated;

-- Mesmo caso no gatilho que recalcula a taxa a partir de um contato: a sessao
-- orfa faz o UPDATE interno falhar e derruba o INSERT/UPDATE/DELETE do
-- contato. A taxa de uma sessao orfa nao tem consumidor, entao so avisa.
CREATE OR REPLACE FUNCTION public.atualiza_taxa_da_sessao_do_contato()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sessao uuid := coalesce(NEW.session_id, OLD.session_id);
  v_taxa numeric;
BEGIN
  IF v_sessao IS NULL THEN
    RETURN NULL;
  END IF;
  v_taxa := public.calcular_taxa_enriquecimento(v_sessao);
  BEGIN
    UPDATE public.lusha_search_sessions
       SET enrichment_rate = v_taxa
     WHERE id = v_sessao
       AND enrichment_rate IS DISTINCT FROM v_taxa;
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE WARNING 'taxa da sessao % nao recalculada: %', v_sessao, SQLERRM;
  END;
  RETURN NULL;
END $function$;

REVOKE ALL ON FUNCTION public.atualiza_taxa_da_sessao_do_contato() FROM public, anon, authenticated;

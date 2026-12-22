CREATE OR REPLACE FUNCTION public.process_due_account_deletions(_limit integer DEFAULT 50)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _ped record;
  _org record;
  _payload jsonb;
  _orgs integer;
  _tok text;
  _n_prof integer := 0;
  _sem_org integer := 0;
  _processados integer := 0;
  _orgs_total integer := 0;
  _erros integer := 0;
  _detalhe jsonb := '[]'::jsonb;
BEGIN
  -- Só cron, service_role ou admin de plataforma. Sem sessão de usuário comum.
  PERFORM public.assert_service_or_admin();

  FOR _ped IN
    SELECT id, user_id, subject_email, due_at
      FROM public.account_deletion_requests
     WHERE status = 'pending'
       AND due_at <= now()
     ORDER BY due_at
     LIMIT greatest(coalesce(_limit, 50), 1)
     FOR UPDATE SKIP LOCKED
  LOOP
    _orgs := 0;

    -- Apaga em cada organização em que o titular ainda consta. A lista vem dos
    -- DSAR espelhados no momento do pedido (e não de organization_members, que
    -- pode ter mudado): é o que o titular viu como "andamento por organização".
    FOR _org IN
      SELECT r.id AS dsar_id, r.organization_id, r.subject_handles, r.subject_urls
        FROM public.data_subject_requests r
       WHERE r.subject_user_id = _ped.user_id
         AND r.request_type = 'erasure'
         AND r.status <> 'completed'
         AND lower(r.subject_email) = lower(_ped.subject_email)
    LOOP
      BEGIN
        _payload := public.erase_subject_data(
          _org_id := _org.organization_id,
          _subject_email := _ped.subject_email,
          _subject_user_id := _ped.user_id,
          _reason := 'auto:account_deletion:' || _ped.id::text,
          _subject_handles := _org.subject_handles,
          _subject_urls := _org.subject_urls
        );

        UPDATE public.data_subject_requests
           SET status = 'completed',
               completed_at = now(),
               result_summary = _payload,
               notes = coalesce(notes, '') ||
                 ' [executado automaticamente no vencimento do prazo (A-157)]',
               updated_at = now()
         WHERE id = _org.dsar_id;

        _orgs := _orgs + 1;
        _orgs_total := _orgs_total + 1;
      EXCEPTION WHEN OTHERS THEN
        -- Uma organização que falha não pode travar as outras nem o pedido:
        -- o erro vira contagem e o pedido continua pendente para a próxima
        -- rodada (o DSAR dela segue aberto).
        _erros := _erros + 1;
        _detalhe := _detalhe || jsonb_build_object(
          'account_deletion_request_id', _ped.id,
          'organization_id', _org.organization_id,
          'erro', SQLERRM
        );
      END;
    END LOOP;

    -- Titular que não pertence a organização nenhuma: não há DSAR espelhado e,
    -- portanto, nada a apagar por organização. O que existe é o perfil global,
    -- que o motor por organização não alcança. Sem este ramo o pedido era
    -- fechado sem apagar coisa alguma.
    IF NOT EXISTS (
      SELECT 1 FROM public.data_subject_requests r
       WHERE r.subject_user_id = _ped.user_id
         AND r.request_type = 'erasure'
         AND lower(r.subject_email) = lower(_ped.subject_email)
    ) THEN
      _tok := public.dsar_token(lower(btrim(_ped.subject_email)));

      UPDATE public.profiles
         SET full_name = _tok,
             avatar_url = NULL,
             updated_at = now()
       WHERE id = _ped.user_id;
      GET DIAGNOSTICS _n_prof = ROW_COUNT;

      INSERT INTO public.audit_logs (organization_id, actor_id, action, table_name, record_id, metadata)
      VALUES (
        NULL,
        NULL,
        'execute'::public.audit_action,
        'account_deletion_requests',
        _ped.id,
        jsonb_build_object(
          'audit_kind', 'dsar.erasure',
          'executed_automatically', true,
          'reason', 'auto:account_deletion:' || _ped.id::text,
          'subject_email_token', _tok,
          'counts', jsonb_build_object('profiles', _n_prof),
          'note', 'titular sem organizacao: apagado o perfil global'
        )
      );

      _sem_org := _sem_org + 1;
    END IF;

    -- Só fecha o pedido quando não sobrou organização pendente.
    IF NOT EXISTS (
      SELECT 1 FROM public.data_subject_requests r
       WHERE r.subject_user_id = _ped.user_id
         AND r.request_type = 'erasure'
         AND r.status <> 'completed'
         AND lower(r.subject_email) = lower(_ped.subject_email)
    ) THEN
      UPDATE public.account_deletion_requests
         SET status = 'completed',
             completed_at = now(),
             updated_at = now()
       WHERE id = _ped.id;

      _processados := _processados + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'executed_at', now(),
    'requests_completed', _processados,
    'requests_without_organization', _sem_org,
    'organizations_erased', _orgs_total,
    'errors', _erros,
    'error_detail', _detalhe
  );
END;
$function$

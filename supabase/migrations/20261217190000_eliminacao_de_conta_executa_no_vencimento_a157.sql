-- =============================================================================
-- A-157 — "Excluir minha conta" executa sozinho quando o prazo vence
-- =============================================================================
-- Achado (auditoria 12, A-157): "'Excluir minha conta' depende de um admin agir
-- no prazo. O titular pede, vê o prazo de 30 dias e acompanha; nada executa a
-- exclusão sozinho quando vence."
--
-- Estado antes: `request_account_deletion` abre o pedido e espelha um DSAR de
-- erasure em cada organização do titular (20261202084000). A execução só
-- acontece se um admin clicar em "Atender" no painel de pedidos LGPD. Admin que
-- não clica = direito do art. 18, VI descumprido, com prazo legal vencido e
-- nenhum registro de que venceu.
--
-- O que esta migration faz:
--   1. `erase_subject_data` passa a aceitar chamador de serviço (cron), do mesmo
--      jeito que `replay_dead_letter_batch` na A-161: sem `auth.uid()` o portão
--      canônico `assert_service_or_admin()` decide, e o recibo registra que o
--      apagamento foi automático (`executed_automatically`).
--   2. `process_due_account_deletions` varre os pedidos vencidos e executa o
--      apagamento em cada organização do titular, fecha os DSAR espelhados e
--      marca o pedido como concluído.
--   3. Um cron diário chama a função.
--
-- Por que é seguro rodar sozinho: o apagamento é o mesmo motor que o admin já
-- usa (pseudonimização irreversível dos identificadores diretos, histórico de
-- negócio e trilha de auditoria preservados), só acontece DEPOIS de vencidos os
-- 30 dias, e o titular pode cancelar a qualquer momento dentro do prazo
-- (`cancel_account_deletion`). Pedido cancelado nunca entra na varredura.
--
-- ⚠️ DADO: esta migration liga apagamento automático de dado de titular.
-- Merge em `main` aplica em produção pelo Supabase Branching. Decisão do dono.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. erase_subject_data aceita chamador de servico (cron)
--    Corpo identico ao da A-158 (20261217150000), com tres mudancas: declaracao
--    de _automatico, portao de servico quando nao ha auth.uid() e o campo
--    executed_automatically no recibo.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.erase_subject_data(_org_id uuid, _subject_email text, _subject_user_id uuid DEFAULT NULL::uuid, _reason text DEFAULT NULL::text, _subject_handles text[] DEFAULT NULL::text[], _subject_urls text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _email text;
  _tok text;
  _masked_email text;
  _handles text[];
  _urls text[];
  _n_stake int := 0;
  _n_lusha int := 0;
  _n_supp int := 0;
  _n_prof int := 0;
  _n_camp int := 0;
  _n_insta int := 0;
  _n_web int := 0;
  _n_reply int := 0;
  _n_survey int := 0;
  _n_comp int := 0;
  _n_dm int := 0;
  _request_id uuid;
  _automatico boolean := false;
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    -- A-157: vencido o prazo de 30 dias, quem executa e o cron, sem sessao de
    -- usuario. O portao canonico de chamador de servico entra no lugar da
    -- checagem de papel; chamada anonima de verdade continua barrada la dentro.
    PERFORM public.assert_service_or_admin();
    _automatico := true;
  ELSIF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode apagar dados de titular' USING ERRCODE = '42501';
  END IF;

  IF _subject_email IS NULL OR position('@' in _subject_email) <= 1 THEN
    RAISE EXCEPTION 'email do titular invalido' USING ERRCODE = '22023';
  END IF;

  _email := lower(btrim(_subject_email));
  _tok := public.dsar_token(_email);
  _masked_email := _tok || '@erased.invalid';
  SELECT coalesce(array_agg(distinct lower(btrim(replace(h, '@', '')))), '{}'::text[])
    INTO _handles
    FROM unnest(coalesce(_subject_handles, '{}'::text[])) AS h
   WHERE btrim(h) <> '';
  _urls := coalesce(_subject_urls, '{}'::text[]);

  _n_stake := public._dsar_pseudonymize(
    'stakeholders', _org_id, _email, _tok, _masked_email,
    '["full_name","email","phone","linkedin_url","notes","avatar_url","raw_data","department","role","seniority","tags"]'::jsonb
  );

  _n_lusha := public._dsar_pseudonymize(
    'lusha_contacts', _org_id, _email, _tok, _masked_email,
    '["full_name","first_name","email","phone_raw","phone_formatted","linkedin_url","raw_lusha_payload","raw_leadcontact_email","raw_leadcontact_phone","company_linkedin_url","x_url","department_pt","department_en","job_title","seniority","linkedin_public_id","linkedin_skills","linkedin_awards","linkedin_certifications","linkedin_courses"]'::jsonb
  );

  _n_supp := public._dsar_pseudonymize(
    'email_suppressions', _org_id, _email, _tok, _masked_email,
    '["email","notes"]'::jsonb
  );

  -- Item 49: contato abordado em campanha de e-mail.
  _n_camp := public._dsar_pseudonymize(
    'campaign_recipients', _org_id, _email, _tok, _masked_email,
    '["full_name","email"]'::jsonb
  );

  -- A-158: a resposta que o titular mandou na campanha. A linha fica (as
  -- metricas de resposta contam linhas, nao conteudo); o que identifica a
  -- pessoa sai.
  _n_reply := public._dsar_pseudonymize(
    'campaign_replies', _org_id, _email, _tok, _masked_email,
    -- `provider_message_id` fica: e NOT NULL sem default (o helper cairia em
    -- DEFAULT e violaria a restricao) e nao identifica a pessoa.
    '["from_email","from_name","subject","snippet","body_text","in_reply_to","thread_id"]'::jsonb,
    'from_email'
  );

  -- A-158: pesquisa de satisfacao. A nota fica (estatistica anonima), o
  -- e-mail e o comentario saem.
  _n_survey := public._dsar_pseudonymize(
    'satisfaction_responses', _org_id, _email, _tok, _masked_email,
    '["contact_email","comment"]'::jsonb,
    'contact_email'
  );

  -- A-158: contato pessoal gravado no cadastro da empresa. O cadastro em si e
  -- dado de pessoa juridica e fica; o e-mail e o telefone do titular saem.
  _n_comp := public._dsar_pseudonymize(
    'companies', _org_id, _email, _tok, _masked_email,
    '["email","phone"]'::jsonb
  );

  -- Item 49: perfil raspado do Instagram. O @handle e o vinculo com a pessoa,
  -- entao ele tambem sai; a linha fica para nao quebrar a fila.
  IF cardinality(_handles) > 0 THEN
    UPDATE public.instagram_scrape_results
       SET target_value = '[apagado]',
           raw = NULL,
           normalized = NULL
     WHERE organization_id = _org_id
       AND lower(btrim(replace(target_value, '@', ''))) = ANY (_handles);
    GET DIAGNOSTICS _n_insta = ROW_COUNT;
  END IF;

  -- Item 49: paginas raspadas do titular. Destroi o conteudo, mantem a linha
  -- (o worker e a contagem de fila dependem dela).
  IF coalesce(cardinality(_urls), 0) > 0 THEN
    UPDATE public.web_scrape_results
       SET title = '[apagado]',
           description = NULL,
           markdown = NULL,
           links = NULL,
           extracted_json = NULL,
           partial_content = NULL
     WHERE organization_id = _org_id
       AND (url = ANY (_urls) OR final_url = ANY (_urls));
    GET DIAGNOSTICS _n_web = ROW_COUNT;

    -- A-158: a busca de decisores guarda a URL do LinkedIn pesquisada e o
    -- payload da consulta.
    UPDATE public.lusha_dm_search_history
       SET linkedin_url = '[apagado]',
           -- `metadata` e NOT NULL DEFAULT '{}': zera em vez de anular.
           metadata = '{}'::jsonb
     WHERE organization_id = _org_id
       AND linkedin_url = ANY (_urls);
    GET DIAGNOSTICS _n_dm = ROW_COUNT;
  END IF;

  -- profiles do usuario titular (escopo global do usuario, nao da org)
  IF _subject_user_id IS NOT NULL THEN
    UPDATE public.profiles
       SET full_name = _tok,
           avatar_url = NULL,
           updated_at = now()
     WHERE id = _subject_user_id;
    GET DIAGNOSTICS _n_prof = ROW_COUNT;
  END IF;

  _result := jsonb_build_object(
    'organization_id', _org_id,
    'executed_at', now(),
    'executed_by', auth.uid(),
    'executed_automatically', _automatico,
    'subject_email_token', _tok,
    'reason', _reason,
    'legal_basis', 'LGPD art. 18 VI / GDPR art. 17 (direito ao esquecimento)',
    'counts', jsonb_build_object(
      'stakeholders', _n_stake,
      'lusha_contacts', _n_lusha,
      'email_suppressions', _n_supp,
      'campaign_recipients', _n_camp,
      'campaign_replies', _n_reply,
      'satisfaction_responses', _n_survey,
      'companies', _n_comp,
      'lusha_dm_search_history', _n_dm,
      'instagram_scrape_results', _n_insta,
      'web_scrape_results', _n_web,
      'profiles', _n_prof
    )
  );

  -- REGRESSAO CORRIGIDA AQUI: a migration 20261126240000 ja tinha arrumado esta
  -- gravacao (audit_logs usa `actor_id`, nao `user_id`; `action` e o enum
  -- `audit_action`, que nao tem 'dsar.erasure'; e `record_id` e NOT NULL), mas a
  -- 20261206230000 recriou a funcao com a versao antiga e desfez o conserto.
  -- Efeito em producao, confirmado hoje no Postgres descartavel com o mesmo
  -- schema: a chamada estourava em "column user_id of relation audit_logs does
  -- not exist" no fim e a transacao inteira voltava atras -- ou seja, o
  -- apagamento do titular nao acontecia.
  SELECT r.id INTO _request_id
    FROM public.data_subject_requests r
   WHERE r.organization_id = _org_id
     AND r.request_type = 'erasure'
     AND lower(r.subject_email) = _email
   ORDER BY r.requested_at DESC
   LIMIT 1;

  _request_id := coalesce(_request_id, _subject_user_id, _org_id);

  INSERT INTO public.audit_logs (organization_id, actor_id, action, table_name, record_id, metadata)
  VALUES (
    _org_id,
    auth.uid(),
    'execute'::public.audit_action,
    'data_subject_requests',
    _request_id,
    _result || jsonb_build_object('audit_kind', 'dsar.erasure')
  );

  RETURN _result;
END;
$function$;

REVOKE ALL ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Varredura dos pedidos vencidos
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_due_account_deletions(_limit integer DEFAULT 50)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

COMMENT ON FUNCTION public.process_due_account_deletions(integer) IS
  'A-157: executa a eliminacao de conta cujo prazo de 30 dias venceu, em cada organizacao do titular, e fecha o pedido. Chamador de servico (cron) apenas.';

REVOKE ALL ON FUNCTION public.process_due_account_deletions(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_due_account_deletions(integer) TO service_role;

-- ---------------------------------------------------------------------------
-- 3. Cron diário. 04:40 UTC = 01:40 em Brasília, fora da janela de uso.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('account-deletion-due-daily')
      WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'account-deletion-due-daily');

    PERFORM cron.schedule(
      'account-deletion-due-daily',
      '40 4 * * *',
      $cron$SELECT public.process_due_account_deletions(50);$cron$
    );
  ELSE
    RAISE NOTICE 'pg_cron ausente: agende account-deletion-due-daily manualmente';
  END IF;
END;
$$;

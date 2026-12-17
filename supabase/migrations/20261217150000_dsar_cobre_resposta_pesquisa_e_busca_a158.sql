-- =============================================================================
-- A-158: o apagamento do titular passa a cobrir respostas, pesquisa de
-- satisfacao, contato na empresa e historico de busca de decisores
-- =============================================================================
-- `erase_subject_data` ja pseudonimizava stakeholders, contatos Lusha,
-- supressoes, destinatarios de campanha, perfis raspados e o proprio profile.
-- Ficavam copias em quatro lugares (auditoria A-158):
--   * `campaign_replies` — a resposta que a pessoa mandou, com `from_email`,
--     `from_name`, assunto e corpo;
--   * `satisfaction_responses` — `contact_email` e o comentario da pesquisa;
--   * `companies` — `email`/`phone` da pessoa gravados no cadastro da empresa;
--   * `lusha_dm_search_history` — a URL do LinkedIn pesquisada.
--
-- As tres primeiras usam o mesmo helper; ele so sabia casar por uma coluna
-- chamada `email`, entao ganha o parametro `_match_col` (padrao `email`, o que
-- mantem as chamadas antigas). Trocar a assinatura exige DROP: `CREATE OR
-- REPLACE` nao adiciona parametro, e deixar as duas versoes tornaria a chamada
-- de 6 argumentos ambigua.
DROP FUNCTION IF EXISTS public._dsar_pseudonymize(text, uuid, text, text, text, jsonb);

CREATE OR REPLACE FUNCTION public._dsar_pseudonymize(
  _tbl text,
  _org_id uuid,
  _email text,
  _token text,
  _masked_email text,
  _cols jsonb,
  _match_col text DEFAULT 'email'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _sets text;
  _n int := 0;
BEGIN
  -- A coluna de casamento entra em `format(%I)`, mas so depois de existir de
  -- fato na tabela: nome vindo de fora nunca vira identificador sem conferencia.
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = _tbl AND column_name = _match_col
  ) THEN
    RETURN 0;
  END IF;

  SELECT string_agg(format('%I = %s', c.col, c.expr), ', ' ORDER BY c.col)
    INTO _sets
  FROM (
    SELECT ic.column_name AS col,
           CASE
             WHEN ic.column_name = 'full_name' THEN quote_literal(_token)
             -- A coluna que identifica a pessoa fica com o e-mail mascarado,
             -- seja ela `email`, `from_email` ou `contact_email`.
             WHEN ic.column_name IN ('email', _match_col) THEN quote_literal(_masked_email)
             WHEN ic.is_nullable = 'YES' THEN 'NULL'
             -- Coluna NOT NULL nao aceita NULL: volta ao proprio default. Ex.:
             -- raw_lusha_payload, raw_leadcontact_email e raw_leadcontact_phone
             -- sao jsonb NOT NULL DEFAULT '{}'::jsonb.
             ELSE 'DEFAULT'
           END AS expr
    FROM jsonb_array_elements_text(_cols) AS k
    JOIN information_schema.columns ic
      ON ic.table_schema = 'public' AND ic.table_name = _tbl AND ic.column_name = k
    -- Coluna GENERATED ALWAYS (ex.: lusha_contacts.linkedin_public_id) nao pode ser escrita.
    WHERE ic.is_generated = 'NEVER'
  ) c;

  IF _sets IS NULL OR _sets = '' THEN
    RETURN 0;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = _tbl AND column_name = 'updated_at'
  ) THEN
    _sets := _sets || ', updated_at = now()';
  END IF;

  EXECUTE format(
    'UPDATE public.%I SET %s WHERE organization_id = $1 AND lower(%I) = $2',
    _tbl, _sets, _match_col
  ) USING _org_id, _email;

  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END;
$$;

COMMENT ON FUNCTION public._dsar_pseudonymize(text, uuid, text, text, text, jsonb, text) IS
  'Pseudonimiza as colunas indicadas das linhas da organizacao cuja coluna '
  '`_match_col` (padrao `email`) seja o e-mail do titular. Usada por '
  'erase_subject_data.';

REVOKE ALL ON FUNCTION public._dsar_pseudonymize(text, uuid, text, text, text, jsonb, text)
  FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._dsar_pseudonymize(text, uuid, text, text, text, jsonb, text)
  TO service_role;

CREATE OR REPLACE FUNCTION public.erase_subject_data(
  _org_id uuid,
  _subject_email text,
  _subject_user_id uuid DEFAULT NULL::uuid,
  _reason text DEFAULT NULL::text,
  _subject_handles text[] DEFAULT NULL::text[],
  _subject_urls text[] DEFAULT NULL::text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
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
$$;

COMMENT ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) IS
  'LGPD art. 18 VI: pseudonimiza os dados do titular na organizacao. Cobre '
  'stakeholders, lusha_contacts, email_suppressions, campaign_recipients, '
  'campaign_replies, satisfaction_responses, companies (email/telefone), '
  'lusha_dm_search_history, instagram_scrape_results, web_scrape_results e '
  'profiles. Grava o recibo em audit_logs (action dsar.erasure).';

REVOKE ALL ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- DSAR completo: campanha, perfil raspado do Instagram e scraping web (item 49)
-- ---------------------------------------------------------------------------
-- MEDIDO EM PRODUCAO: `export_subject_data` devolvia apenas `stakeholders`,
-- `lusha_contacts`, `email_suppressions`, `organization_members`, `profiles` e
-- a CONTAGEM de atividades; `erase_subject_data` pseudonimizava apenas as tres
-- primeiras. Ficavam de fora justamente as tabelas que guardam dado de pessoa
-- fisica em texto claro:
--
--   campaign_recipients     email + full_name do contato abordado em campanha;
--   instagram_scrape_results  `target_value` (@perfil) e `raw` (o payload do
--                             perfil raspado) — dado pessoal de terceiro;
--   web_scrape_results      `url`, `title`, `markdown` e `extracted_json` de
--                             paginas raspadas (perfil profissional, noticia).
--
-- DECISAO
--   Exportar (art. 18 II) e apagar (art. 18 VI) viram o mesmo conjunto de
--   tabelas. O que entra no relatorio e o que o apagamento alcanca: uma tabela
--   coberta so num dos lados e a receita para dizer "nao guardamos nada" e
--   continuar guardando.
--
--   `instagram_scrape_results` e `web_scrape_results` NAO tem e-mail: o vinculo
--   com o titular e o `target_value` do Instagram (o @handle) e a URL do
--   scraping. Por isso o DSAR aceita `_subject_handles` (lista de @handles) e
--   `_subject_urls` (lista de prefixos de URL), ambos opcionais: sem eles a
--   funcao se comporta exatamente como antes.
--
--   Apagar dado raspado significa destruir o conteudo e manter a linha, para
--   nao quebrar fila nem contagem. As colunas sao zeradas com valor neutro
--   (`[apagado]` em texto, NULL no payload) — nunca DELETE.
-- ---------------------------------------------------------------------------

-- 1. Exportacao ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.export_subject_data(
  _org_id uuid,
  _subject_email text,
  _subject_user_id uuid DEFAULT NULL,
  _subject_handles text[] DEFAULT NULL,
  _subject_urls text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  _email text;
  _handles text[];
  _urls text[];
  _stakeholders jsonb;
  _lusha jsonb;
  _suppressions jsonb;
  _memberships jsonb;
  _profile jsonb;
  _campaign jsonb;
  _instagram jsonb;
  _web jsonb;
  _activities int;
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode exportar dados de titular' USING ERRCODE = '42501';
  END IF;

  IF _subject_email IS NULL OR position('@' in _subject_email) <= 1 THEN
    RAISE EXCEPTION 'email do titular invalido' USING ERRCODE = '22023';
  END IF;

  _email := lower(btrim(_subject_email));
  SELECT coalesce(array_agg(distinct lower(btrim(replace(h, '@', '')))), '{}'::text[])
    INTO _handles
    FROM unnest(coalesce(_subject_handles, '{}'::text[])) AS h
   WHERE btrim(h) <> '';
  _urls := coalesce(_subject_urls, '{}'::text[]);

  SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.created_at), '[]'::jsonb)
    INTO _stakeholders
  FROM public.stakeholders s
  WHERE s.organization_id = _org_id
    AND (lower(s.email) = _email OR (_subject_user_id IS NOT NULL AND s.user_id = _subject_user_id));

  SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.created_at), '[]'::jsonb)
    INTO _lusha
  FROM public.lusha_contacts l
  WHERE l.organization_id = _org_id
    AND lower(l.email) = _email;

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.created_at), '[]'::jsonb)
    INTO _suppressions
  FROM public.email_suppressions e
  WHERE e.organization_id = _org_id
    AND lower(e.email) = _email;

  SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.created_at), '[]'::jsonb)
    INTO _memberships
  FROM public.organization_members m
  WHERE m.organization_id = _org_id
    AND _subject_user_id IS NOT NULL
    AND m.user_id = _subject_user_id;

  IF _subject_user_id IS NOT NULL THEN
    SELECT to_jsonb(p) INTO _profile FROM public.profiles p WHERE p.id = _subject_user_id;
  END IF;

  -- Item 49: abordagem em campanha de e-mail.
  SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.created_at), '[]'::jsonb)
    INTO _campaign
  FROM public.campaign_recipients c
  WHERE c.organization_id = _org_id
    AND lower(c.email) = _email;

  -- Item 49: perfil raspado do Instagram (@handle).
  SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.created_at), '[]'::jsonb)
    INTO _instagram
  FROM public.instagram_scrape_results i
  WHERE i.organization_id = _org_id
    AND cardinality(_handles) > 0
    AND lower(btrim(replace(i.target_value, '@', ''))) = ANY (_handles);

  -- Item 49: paginas raspadas (URL do perfil ou da materia).
  SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY w.created_at), '[]'::jsonb)
    INTO _web
  FROM public.web_scrape_results w
  WHERE w.organization_id = _org_id
    AND cardinality(_urls) > 0
    AND (w.url = ANY (_urls) OR w.final_url = ANY (_urls));

  SELECT count(*)::int INTO _activities
  FROM public.deal_activities a
  WHERE a.organization_id = _org_id
    AND (
      lower(coalesce(a.content, '')) LIKE '%' || _email || '%'
      OR lower(coalesce(a.title, '')) LIKE '%' || _email || '%'
    );

  _result := jsonb_build_object(
    'organization_id', _org_id,
    'generated_at', now(),
    'generated_by', auth.uid(),
    'subject', jsonb_build_object(
      'email', _email,
      'user_id', _subject_user_id,
      'handles', to_jsonb(_handles),
      'urls', to_jsonb(_urls),
      'legal_basis', 'LGPD art. 18 II / GDPR art. 15 (direito de acesso e portabilidade)'
    ),
    'stakeholders', _stakeholders,
    'lusha_contacts', _lusha,
    'email_suppressions', _suppressions,
    'memberships', _memberships,
    'profile', _profile,
    'campaign_recipients', _campaign,
    'instagram_scrape_results', _instagram,
    'web_scrape_results', _web,
    'deal_activities_mentioning_subject', _activities,
    'counts', jsonb_build_object(
      'stakeholders', jsonb_array_length(_stakeholders),
      'lusha_contacts', jsonb_array_length(_lusha),
      'email_suppressions', jsonb_array_length(_suppressions),
      'memberships', jsonb_array_length(_memberships),
      'campaign_recipients', jsonb_array_length(_campaign),
      'instagram_scrape_results', jsonb_array_length(_instagram),
      'web_scrape_results', jsonb_array_length(_web),
      'deal_activities', _activities
    )
  );

  RETURN _result;
END;
$fn$;

COMMENT ON FUNCTION public.export_subject_data(uuid, text, uuid, text[], text[]) IS
  'Relatorio completo de titularidade (LGPD art. 18 II). Cobre o mesmo conjunto de tabelas que erase_subject_data apaga.';

REVOKE ALL ON FUNCTION public.export_subject_data(uuid, text, uuid, text[], text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.export_subject_data(uuid, text, uuid, text[], text[]) TO authenticated;

-- A assinatura antiga deixaria a chamada antiga passando por uma funcao que nao
-- consulta as tabelas novas. Some com ela para sobrar uma porta so.
DROP FUNCTION IF EXISTS public.export_subject_data(uuid, text, uuid);

-- 2. Apagamento ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.erase_subject_data(
  _org_id uuid,
  _subject_email text,
  _subject_user_id uuid DEFAULT NULL,
  _reason text DEFAULT NULL,
  _subject_handles text[] DEFAULT NULL,
  _subject_urls text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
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
      'instagram_scrape_results', _n_insta,
      'web_scrape_results', _n_web,
      'profiles', _n_prof
    )
  );

  INSERT INTO public.audit_logs (organization_id, user_id, action, table_name, metadata)
  VALUES (
    _org_id,
    auth.uid(),
    'dsar.erasure',
    'data_subject_requests',
    _result
  );

  RETURN _result;
END;
$fn$;

COMMENT ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) IS
  'Pseudonimiza todo dado direto do titular (LGPD art. 18 VI), inclusive campanha, Instagram e scraping web.';

REVOKE ALL ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erase_subject_data(uuid, text, uuid, text, text[], text[]) TO authenticated;

-- A versao de 4 argumentos apagaria menos que o relatorio exporta. Sai.
DROP FUNCTION IF EXISTS public.erase_subject_data(uuid, text, uuid, text);

-- 3. Quem chama precisa continuar funcionando ----------------------------------
-- `fulfill_dsar_request` chamava as duas funcoes pela assinatura antiga. Como as
-- assinaturas foram removidas acima, a chamada passa a ser nomeada nas novas
-- colunas opcionais. Corpo identico ao vigente em producao.
CREATE OR REPLACE FUNCTION public.fulfill_dsar_request(
  _org_id uuid,
  _request_id uuid,
  _notes text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _req public.data_subject_requests%ROWTYPE;
  _payload jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode atender pedido de titular' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO _req
  FROM public.data_subject_requests
  WHERE id = _request_id AND organization_id = _org_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido nao encontrado nesta organizacao' USING ERRCODE = 'P0002';
  END IF;

  IF _req.status = 'completed' THEN
    RETURN jsonb_build_object('status', 'already_completed', 'request_id', _request_id);
  END IF;

  IF _req.request_type = 'erasure' THEN
    _payload := public.erase_subject_data(
      _org_id := _org_id,
      _subject_email := _req.subject_email,
      _subject_user_id := _req.subject_user_id,
      _reason := 'dsar:' || _request_id::text,
      _subject_handles := _req.subject_handles,
      _subject_urls := _req.subject_urls
    );
  ELSE
    _payload := public.export_subject_data(
      _org_id := _org_id,
      _subject_email := _req.subject_email,
      _subject_user_id := _req.subject_user_id,
      _subject_handles := _req.subject_handles,
      _subject_urls := _req.subject_urls
    );
  END IF;

  UPDATE public.data_subject_requests
     SET status = 'completed',
         completed_at = now(),
         handled_by = auth.uid(),
         notes = coalesce(_notes, notes),
         result_summary = _payload,
         updated_at = now()
   WHERE id = _request_id;

  RETURN jsonb_build_object(
    'status', 'completed',
    'request_id', _request_id,
    'request_type', _req.request_type,
    'result', _payload
  );
END;
$function$;
-- 4. O pedido guarda os vinculos que nao sao e-mail --------------------------
-- Instagram e scraper web identificam a pessoa por @handle e por URL, nao por
-- e-mail. Sem guardar esses vinculos no pedido, atender o pedido depois nao tem
-- como alcancar esses dados: a informacao se perde entre o cadastro e a execucao.
ALTER TABLE public.data_subject_requests
  ADD COLUMN IF NOT EXISTS subject_handles text[],
  ADD COLUMN IF NOT EXISTS subject_urls text[];

CREATE OR REPLACE FUNCTION public.create_dsar_request(
  _org_id uuid,
  _request_type text,
  _subject_email text,
  _subject_name text DEFAULT NULL::text,
  _subject_user_id uuid DEFAULT NULL::uuid,
  _legal_basis text DEFAULT NULL::text,
  _notes text DEFAULT NULL::text,
  _subject_handles text[] DEFAULT NULL::text[],
  _subject_urls text[] DEFAULT NULL::text[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_org_role(_org_id, auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'apenas admin da organizacao pode registrar pedido de titular' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.data_subject_requests (
    organization_id, request_type, subject_email, subject_name,
    subject_user_id, legal_basis, notes, due_at, subject_handles, subject_urls
  ) VALUES (
    _org_id, _request_type, lower(btrim(_subject_email)), _subject_name,
    _subject_user_id, _legal_basis, _notes, now() + interval '30 days',
    _subject_handles, _subject_urls
  )
  RETURNING id INTO _id;

  RETURN _id;
END;
$function$;
-- Esta assinatura tem NOVE parametros (os sete da 20261122250000 mais handles e
-- urls de scraping). O CREATE OR REPLACE nao substitui a versao antiga, porque a
-- lista de entradas mudou: as duas passam a existir. E o REVOKE da
-- 20261204220000 cita a assinatura de sete, que nao alcanca esta. Sem as duas
-- linhas abaixo a funcao nova nasce executavel por PUBLIC e por anon -- medido
-- no replay, anon executava create_dsar_request. Abrir pedido de titular de
-- dado (LGPD) nao pode ficar ao alcance do visitante sem login.
REVOKE ALL ON FUNCTION public.create_dsar_request(uuid, text, text, text, uuid, text, text, text[], text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_dsar_request(uuid, text, text, text, uuid, text, text, text[], text[]) TO authenticated;

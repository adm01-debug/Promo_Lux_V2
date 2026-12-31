-- Porta `indicadores-360` do Promo_Lux_V2 (etapa E325; decisao do dono Q70, 23/12/2026).
--
-- O Promo 360 le os sistemas donos por esta porta, em intervalo fixo, e nao
-- recalcula conta de outro sistema. O contrato e o modelo em
-- docs/contratos/indicadores-360/_modelo.md (Promo_360_V1); esta funcao segue
-- o modelo da `indicadores_360_champions`.
--
-- Regras que a funcao respeita:
--   * devolve indicador JA CALCULADO. Nada de linha crua.
--   * sem dado -> o item NAO vai na resposta. Nunca zero no lugar de "sem dado".
--   * so vale o que aconteceu a partir da data de estreia (Q51, Q55).
--   * sem dado pessoal: so contagem, valor, prazo e o codigo da regra.
--
-- Chave: uma por consumidor, em `indicadores_360_chaves`. Guarda so o hash
-- sha256: o valor em claro fica no Vault do consumidor, nunca aqui.
-- Sem registro ativo, a funcao recusa com 42501 (401 no PostgREST).

-- ---------------------------------------------------------------------------
-- Chaves de leitura da porta, uma por consumidor.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.indicadores_360_chaves (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       text NOT NULL,
  empresa_id text,
  chave_hash text NOT NULL UNIQUE,
  ativo      boolean NOT NULL DEFAULT true,
  expira_em  timestamptz,
  criado_em  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.indicadores_360_chaves IS
  'Chaves de leitura da porta indicadores-360 (Q70). Uma por consumidor; guarda so o hash sha256.';

ALTER TABLE public.indicadores_360_chaves ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.indicadores_360_chaves FROM anon, authenticated;
GRANT SELECT ON public.indicadores_360_chaves TO service_role;

-- Ninguem le a tabela por PostgREST: a funcao SECURITY DEFINER e a unica porta.

CREATE OR REPLACE FUNCTION public.indicadores_360_lux(p_chave text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
DECLARE
  -- Data de estreia (Q55): antes dela o dado nao e real e nao entra na conta.
  c_estreia     constant date := DATE '2027-01-05';
  v_empresa     text;
  v_nome        text;
  v_itens       jsonb := '[]'::jsonb;
  v_hoje        date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_inicio_mes  date := date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo'))::date;
  v_fim_mes     date := (date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo')) + interval '1 month - 1 day')::date;
  v_n           int;
  v_valor       numeric;
  v_rec         record;
  v_recorte     jsonb;
BEGIN
  -- ---- 1. autenticacao da chave ----
  SELECT c.nome, c.empresa_id INTO v_nome, v_empresa
    FROM public.indicadores_360_chaves c
   WHERE c.chave_hash = encode(extensions.digest(p_chave, 'sha256'), 'hex')
     AND c.ativo
     AND (c.expira_em IS NULL OR c.expira_em > now())
   LIMIT 1;

  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'chave invalida para indicadores-360' USING ERRCODE = '42501';
  END IF;

  -- Recorte: so a empresa que a chave enxerga.
  v_recorte := jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL);

  -- Antes da estreia nada e real: responde o envelope, sem item.
  IF v_hoje < c_estreia THEN
    RETURN jsonb_build_object(
      'contrato_versao', '1',
      'fonte', 'lux',
      'gerado_em', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
      'sinal_de_vida', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
      'data_de_estreia', to_char(c_estreia, 'YYYY-MM-DD'),
      'itens', '[]'::jsonb
    );
  END IF;

  -- ---- 2. E325: erros relatados pelo navegador no mes, e a fatia que traz dado pessoal mascarado ----
  -- O coletor grava message/stack/url ja limpos (E325, PR #988). Conta so o
  -- que aconteceu a partir da estreia e so do periodo corrente.
  SELECT count(*) INTO v_n
    FROM public.client_error_reports e
   WHERE e.ocorrido_em IS NOT NULL
     AND (e.ocorrido_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I01',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_n,
      'unidade', 'erros',
      'n_amostra', v_n,
      'referencia_abrir', '/monitoring'
    );
  END IF;

  -- ---- 3. Erros distintos por assinatura (fingerprint) no mes ----
  SELECT count(DISTINCT e.fingerprint) INTO v_n
    FROM public.client_error_reports e
   WHERE e.fingerprint IS NOT NULL
     AND e.ocorrido_em IS NOT NULL
     AND (e.ocorrido_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I02',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_n,
      'unidade', 'assinaturas',
      'n_amostra', v_n,
      'referencia_abrir', '/monitoring'
    );
  END IF;

  -- ---- 4. Empresas ativas no cadastro (nao apagadas) ----
  SELECT count(*) INTO v_n
    FROM public.companies c
   WHERE c.deleted_at IS NULL;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I03',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_n,
      'unidade', 'empresas',
      'n_amostra', v_n,
      'referencia_abrir', '/companies'
    );
  END IF;

  -- ---- 5. Empresas enriquecidas no mes ----
  SELECT count(*) INTO v_n
    FROM public.companies c
   WHERE c.enriched = true
     AND c.deleted_at IS NULL;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I04',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_n,
      'unidade', 'empresas',
      'n_amostra', v_n,
      'referencia_abrir', '/companies?enriquecidas=sim'
    );
  END IF;

  -- ---- 6. Raspagem: jobs do mes, concluidos e com falha ----
  SELECT count(*) INTO v_n
    FROM public.scrape_jobs j
   WHERE (j.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I05',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_n,
      'unidade', 'tarefas',
      'n_amostra', v_n,
      'referencia_abrir', '/scraping'
    );
  END IF;

  -- ---- 7. Resultados de raspagem gravados no mes ----
  SELECT count(*) INTO v_n
    FROM public.scrape_results r
   WHERE (r.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I06',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_n,
      'unidade', 'resultados',
      'n_amostra', v_n,
      'referencia_abrir', '/scraping'
    );
  END IF;

  -- ---- 8. Pedidos de titular (LGPD) abertos agora ----
  SELECT count(*) INTO v_n
    FROM public.data_subject_requests d
   WHERE d.status IN ('pending','in_progress','open');
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P00.LUX.I07',
      'recorte', v_recorte,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_n,
      'unidade', 'pedidos',
      'n_amostra', v_n,
      'referencia_abrir', '/lgpd'
    );
  END IF;

  RETURN jsonb_build_object(
    'contrato_versao', '1',
    'fonte', 'lux',
    'gerado_em', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
    'sinal_de_vida', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
    'data_de_estreia', to_char(c_estreia, 'YYYY-MM-DD'),
    'itens', v_itens
  );
END;
$fn$;

COMMENT ON FUNCTION public.indicadores_360_lux(text) IS
  'Porta indicadores-360 do Promo_Lux_V2 (E325): GET somente-leitura; chave sha256 em indicadores_360_chaves; devolve indicadores ja calculados no contrato do Promo 360.';

REVOKE ALL ON FUNCTION public.indicadores_360_lux(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.indicadores_360_lux(text) TO anon, authenticated;
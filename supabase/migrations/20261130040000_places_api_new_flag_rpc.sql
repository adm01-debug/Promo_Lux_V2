-- Etapa 136: interruptor da Places API (New) passa a gravar de verdade.
--
-- Causa raiz (dois defeitos encadeados):
--   1) O componente escrevia direto em feature_flags, que tem apenas policy de SELECT
--      ("Feature flags are viewable by org" e "Users can view their org feature flags").
--      Um UPDATE sem policy afeta zero linhas sem erro: o interruptor parecia mudar e nao mudava.
--   2) Mesmo que gravasse, o worker gmaps-places-search nunca consultava a flag — o botao nao
--      controlava custo nenhum. A leitura passa a existir no proprio worker.
--
-- Escopo: a flag e global (feature_flags.flag_key tem indice unico sem organization_id).
-- A escrita fica restrita a administrador da plataforma via funcao SECURITY DEFINER, no padrao
-- das demais funcoes privilegiadas do repositorio. A policy de escrita da tabela NAO e aberta:
-- feature_flags e lida por varias telas e qualquer usuario poderia ligar/desligar recursos de todos.

CREATE OR REPLACE FUNCTION public.set_places_api_new_flag(_enabled boolean)
RETURNS public.feature_flags
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result public.feature_flags%ROWTYPE;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  IF NOT public.has_role(uid, 'admin'::app_role) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.feature_flags (flag_key, is_enabled, config)
  VALUES (
    'use_places_api_new',
    COALESCE(_enabled, false),
    jsonb_build_object(
      'description', 'Melhoria #3 — usa Places API (New) oficial em vez de scraping HTML. Requer conector Google Maps linkado.',
      'requires_connector', 'google_maps'
    )
  )
  ON CONFLICT (flag_key) DO UPDATE
    SET is_enabled = COALESCE(_enabled, false),
        updated_at = now()
  RETURNING * INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.set_places_api_new_flag(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_places_api_new_flag(boolean) TO authenticated;

-- Leitura usada pelo worker (service_role ja pode ler a tabela; a funcao existe para que o
-- worker nao precise conhecer o schema da flag e para devolver false quando a linha nao existe).
CREATE OR REPLACE FUNCTION public.is_places_api_new_enabled()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT is_enabled FROM public.feature_flags WHERE flag_key = 'use_places_api_new'),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_places_api_new_enabled() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_places_api_new_enabled() TO authenticated, service_role;
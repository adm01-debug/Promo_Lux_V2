-- =========================================================================
-- ETAPA 117 (G20-1): normaliza os CNPJ gravados fora do padrao de 14 digitos.
--
-- Por que: `src/schemas/company.ts:5-16` valida CNPJ com digito verificador,
-- mas nada disso vale para raspagem, importacao de planilha, edge function ou
-- API externa, que escrevem direto na tabela. As tabelas de cache exigem o
-- formato cru (`20260723163333_*.sql:4,36` tem `cnpj ~ '^[0-9]{14}$'`), entao
-- empresa com "12.345.678/0001-90" NUNCA casa com o cache de enriquecimento e
-- o cliente paga a consulta de novo.
--
-- O que esta migration faz, em duas passadas:
--   1. tira tudo o que nao e digito (pontuacao, espaco, traco);
--   2. o que nao resultar em exatamente 14 digitos vira NULL -- nunca se
--      inventa digito que falta.
--
-- Reversibilidade por registro: o valor anterior fica em
-- `raw_data->>'cnpj_antes_normalizacao'` (a coluna `raw_data` jsonb ja existe
-- e e usada para o payload bruto das fontes). `git revert` NAO desfaz
-- alteracao de dado; para desfazer, use a consulta no fim deste arquivo.
--
-- Idempotente: a segunda execucao nao encontra mais linha fora do padrao
-- (os `WHERE` so pegam o que divergir) e nao sobrescreve o valor guardado
-- (`jsonb_build_object` so entra em linha que ainda nao tem a chave).
-- =========================================================================

-- Passada 1: guarda o original e remove o que nao e digito.
UPDATE public.companies
   SET raw_data = COALESCE(raw_data, '{}'::jsonb)
                  || jsonb_build_object('cnpj_antes_normalizacao', cnpj),
       cnpj = regexp_replace(cnpj, '\D', '', 'g')
 WHERE cnpj IS NOT NULL
   AND cnpj <> regexp_replace(cnpj, '\D', '', 'g')
   AND NOT (COALESCE(raw_data, '{}'::jsonb) ? 'cnpj_antes_normalizacao');

-- Passada 2: o que sobrou com tamanho invalido nao e CNPJ -- anula.
UPDATE public.companies
   SET raw_data = COALESCE(raw_data, '{}'::jsonb)
                  || jsonb_build_object('cnpj_antes_normalizacao', cnpj),
       cnpj = NULL
 WHERE cnpj IS NOT NULL
   AND cnpj !~ '^[0-9]{14}$'
   AND NOT (COALESCE(raw_data, '{}'::jsonb) ? 'cnpj_antes_normalizacao');

-- Resto: linha que ja tinha o valor guardado numa execucao anterior e ainda
-- esta fora do padrao (so acontece se alguem gravou de novo no meio) -- anula
-- sem sobrescrever o historico.
UPDATE public.companies
   SET cnpj = NULL
 WHERE cnpj IS NOT NULL
   AND cnpj !~ '^[0-9]{14}$';

-- Levantamento para o corpo da PR (rodar ANTES de aplicar, em leitura):
--   SELECT count(*) FILTER (WHERE cnpj <> regexp_replace(cnpj,'\D','','g')) AS normalizaveis,
--          count(*) FILTER (WHERE regexp_replace(cnpj,'\D','','g') !~ '^[0-9]{14}$') AS anulados,
--          count(*) AS fora_do_padrao
--     FROM public.companies
--    WHERE cnpj IS NOT NULL AND cnpj !~ '^[0-9]{14}$';
--   SELECT id, name, cnpj FROM public.companies
--    WHERE cnpj IS NOT NULL AND cnpj !~ '^[0-9]{14}$' ORDER BY name;
--
-- Desfazer (por registro, se o dono pedir):
--   UPDATE public.companies
--      SET cnpj = raw_data->>'cnpj_antes_normalizacao',
--          raw_data = raw_data - 'cnpj_antes_normalizacao'
--    WHERE raw_data ? 'cnpj_antes_normalizacao';

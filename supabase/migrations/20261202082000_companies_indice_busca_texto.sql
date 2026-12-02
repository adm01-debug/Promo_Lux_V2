-- =============================================================================
-- Etapa 246 — Índice de busca por texto para a lista de empresas (achado G19-1)
-- =============================================================================
-- Contexto: a etapa 233 moveu a busca da lista de empresas para o servidor. A
-- consulta que a tela emite hoje (src/components/lux/CompaniesView.tsx) é:
--
--   select <colunas> from public.companies
--    where organization_id = $1 and deleted_at is null
--      and (name ilike '%termo%' or sector ilike '%termo%'
--           or location ilike '%termo%' or email ilike '%termo%')
--    order by <coluna> , id limit 20 offset N
--
-- Sem índice de texto cada busca percorre a tabela: `ilike '%...%'` não usa
-- índice btree, só trigrama (pg_trgm).
--
-- Por que QUATRO índices e não um só em `name`: o `OR` acima só vira BitmapOr
-- se TODOS os ramos tiverem índice. Um índice apenas em `name` não evita o
-- seq scan enquanto a mesma consulta também compara setor, localização e
-- e-mail — que é o que a tela oferece hoje.
--
-- Por que NÃO um índice composto com `organization_id`: GIN com coluna btree
-- (uuid) exige a extensão `btree_gin`, que não foi confirmada neste projeto
-- (a sessão que escreveu esta migration não tinha acesso ao banco). O recorte
-- por organização continua servido por
-- `idx_companies_active (organization_id) WHERE deleted_at IS NULL`
-- (20260712115310) e o planejador combina os dois com BitmapAnd. Reavaliar
-- depois da medição da etapa 243.
--
-- Custo aceito: quatro índices GIN encarecem INSERT/UPDATE em `companies`
-- (raspagem em lote) e ocupam espaço pago. Por isso são parciais em
-- `deleted_at IS NULL` — a lixeira não entra no índice.
--
-- ATENÇÃO (motivo da aprovação humana): `CREATE INDEX` sem CONCURRENTLY
-- bloqueia escrita em `public.companies` enquanto constrói, e CONCURRENTLY não
-- roda dentro de bloco transacional (o runner de migration abre transação).
-- Em carteira grande isso é uma janela de escrita indisponível.
--
-- Reverter: DROP INDEX IF EXISTS public.idx_companies_{name,sector,location,
-- email}_trgm;  (a extensão pg_trgm pode ficar, é inofensiva).
-- =============================================================================

BEGIN;

-- `gin_trgm_ops` é resolvido pelo search_path no momento do CREATE INDEX. O
-- projeto mantém `extensions` no search_path do banco (20260721084800).
SET LOCAL search_path = public, extensions;

-- Se pg_trgm já existir em outro schema, o IF NOT EXISTS apenas avisa e segue.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX IF NOT EXISTS idx_companies_name_trgm
  ON public.companies USING gin (name gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_companies_sector_trgm
  ON public.companies USING gin (sector gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_companies_location_trgm
  ON public.companies USING gin (location gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_companies_email_trgm
  ON public.companies USING gin (email gin_trgm_ops)
  WHERE deleted_at IS NULL;

COMMENT ON INDEX public.idx_companies_name_trgm IS
  'Etapa 246: busca por parte do nome na lista de empresas (ilike %termo%).';
COMMENT ON INDEX public.idx_companies_sector_trgm IS
  'Etapa 246: busca por parte do setor na lista de empresas (ilike %termo%).';
COMMENT ON INDEX public.idx_companies_location_trgm IS
  'Etapa 246: busca por parte da localizacao na lista de empresas (ilike %termo%).';
COMMENT ON INDEX public.idx_companies_email_trgm IS
  'Etapa 246: busca por parte do e-mail na lista de empresas (ilike %termo%).';

COMMIT;

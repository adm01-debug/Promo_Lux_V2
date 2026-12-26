-- Levantamento somente leitura das etapas 055 e 057 (docs/qa/LEVANTAMENTO-055-057.md).
-- Nenhuma escrita: apenas SELECT.
\pset pager off
\echo '===== 055.1/055.2: jobs gmaps ====='
select count(*) filter (where external_id is not null) as jobs_com_external_id,
       count(*) as jobs_total
from public.gmaps_scrape_jobs;
\echo '===== colunas de gmaps_scrape_jobs ====='
select column_name, data_type from information_schema.columns
where table_schema='public' and table_name='gmaps_scrape_jobs' order by ordinal_position;
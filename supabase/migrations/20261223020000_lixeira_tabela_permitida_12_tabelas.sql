-- Bug medido em producao (2026-12-23): `lixeira_tabela_permitida` so conhecia
-- 8 tabelas, embora `20261216010000_lixeira_templates_relatorios.sql` (R1.5)
-- estivesse registrada como aplicada e o `statements` gravado em
-- `schema_migrations` contenha o SQL com as 12.
--
-- Causa: `20261217231300_search_path_fixo_em_toda_funcao_a045.sql` (A-045)
-- recriou a funcao a partir de uma copia do catalogo feita ANTES da R1.5 e
-- devolveu a lista de 8. Como ela roda depois (17231300 > 16010000), ganha.
-- Consequencia: `email_templates`, `scheduled_reports`, `teams` e
-- `message_channels` tem `deleted_at` e aparecem na Lixeira do front
-- (`SOFT_DELETE_TABLE_LIST` de src/integrations/supabase/withOrg.ts), mas
-- `db.trash`/`db.restore`/`db.hardDelete` recusavam com "tabela sem lixeira".
--
-- Reproduzido no replay (postgres 17.12 + auth/realtime/storage emulados,
-- 487 migrations aplicadas): a funcao termina com 8 tabelas. Corrigimos na
-- origem (a A-045 agora reescreve as 12) e esta migration efetiva o estado
-- correto em qualquer banco que ja tenha rodado a A-045.
--
-- Idempotente: `CREATE OR REPLACE` + grants/comentario regravados.
CREATE OR REPLACE FUNCTION public.lixeira_tabela_permitida(_tabela text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  SELECT _tabela IN (
    'companies','deals','campaigns','workflows',
    'email_suppressions','email_accounts','api_keys','webhooks',
    'email_templates','scheduled_reports',
    'teams','message_channels'
  );
$function$;

revoke all on function public.lixeira_tabela_permitida(text) from public;
revoke all on function public.lixeira_tabela_permitida(text) from anon, authenticated;

comment on function public.lixeira_tabela_permitida(text) is
  'Tabelas com lixeira (ADR-008). Precisa casar com SOFT_DELETE_TABLE_LIST de src/integrations/supabase/withOrg.ts: tabela fora daqui nao pode ser listada, restaurada nem expurgada pela Lixeira.';

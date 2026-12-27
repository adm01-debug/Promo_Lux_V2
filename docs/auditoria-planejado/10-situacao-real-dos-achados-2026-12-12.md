# Situação real dos achados — verificação de 2026-12-12

Este documento existe para **impedir retrabalho**. O `04-qa-plano-148-300-achados-cenarios.md` é um
retrato de **2026-11-28** (`main` = `e6143c2`) e ficou defasado: várias linhas marcadas `AUSENTE` já
estão resolvidas em produção e na `main`. O status vivo do plano é `docs/qa/05-PROGRESSO.md`
(hoje: **300 de 300 etapas concluídas** — leia a [errata](../qa/05-PROGRESSO.md): isso não significa sistema pronto).

## Como isto foi verificado

- **Banco:** projeto `pttzwlbidamibjssqiqb` (produção), via Management API — catálogo (`pg_constraint`,
  `pg_policies`, `information_schema`, `pg_get_functiondef`) e `supabase_migrations.schema_migrations`.
- **Código:** leitura da `main` atual (`4cd9fd029`, PR #561).
- Tudo que envolve SQL foi conferido em produção; nada aqui é dedução a partir de nome de branch ou PR.

Estado medido hoje: `supabase_migrations` = **404 migrations aplicadas**, última `20261211120000`.

## Achados do `03-ACHADOS` reclassificados

| Achado | Veredito em 2026-11-28 | Situação em 2026-12-12 | Evidência |
|---|---|---|---|
| **G7-1** Excluir conta não existe | AUSENTE | **FECHADO** | tabela `account_deletion_requests` existe em produção com `status`, `due_at`, `cancelled_at`, `completed_at`, `dsar_request_ids` (0 linhas hoje — ninguém pediu exclusão) |
| **G7-2** MFA obrigatória para admin é falsa | AUSENTE | **FECHADO** | `src/lib/mfa-policy.ts` + `src/contexts/AuthContext.tsx:19-21` (`computeMfaRequired`, `getAuthenticatorAssuranceLevel`, `adminMfaEnrollmentRequired`) |
| **G7-3** DPO em branco | AUSENTE | **FECHADO** | `docs/LGPD.md:15` — DPO **Abner**, `ti@promobrindes.com.br`, publicado em `/privacidade` |
| **G20-1** CNPJ validado só na tela | AUSENTE | **FECHADO** | constraint `companies_cnpj_formato` presente em produção; migrations `20261202060000` e `20261202060100` aplicadas |
| **G20-2** colunas de situação aceitam qualquer texto | AUSENTE | **FECHADO** | censo de produção: 30 colunas de situação; **7 são ENUM** (`campaigns`, `workflows`, `scrape_jobs`, `scrape_queue`, `web_scrape_queue`, `automation_steps`), **20 têm CHECK** (inclui `webhook_deliveries_status_check`: `pending/sending/success/failed/retrying`) e as **3 restantes são livres por desenho** — `companies.business_status` (valor do provedor, ex. `OPERATIONAL`), `mirror_employees.status` (espelho de RH externo) e `vault_cookie_snapshots.health_status` (462/462 nulos) |
| **G20-3** tabelas guardam a organização sem vínculo formal | AUSENTE | **FECHADO** com 1 resíduo | 88 de 89 tabelas com `organization_id` já têm FK para `organizations` (etapas 132 / PR #385). A última é `client_error_reports.organization_id` → PR **#577**, SQL validado em produção com `begin; … rollback;` → `fk_ok` |
| **G20-4** políticas de leitura não filtram `deleted_at` | AUSENTE | **FECHADO** | as 13 tabelas com `deleted_at` têm política de leitura com o filtro; ex. `companies` e `deals` → `Members view … is_org_member(organization_id, auth.uid()) AND (deleted_at IS NULL)`. A política de **UPDATE** não filtrar é intencional: é o caminho de restauração da lixeira, agora protegido por admin (PR #566) |
| **G22-6** erro interno entregue ao cliente | AUSENTE | **FECHADO** | `supabase/functions/public-api/index.ts` responde só mensagens fixas (`Invalid or expired API key`, `Unknown resource`, `Rate limit exceeded…`, `Payload invalido`); nenhum `error.message` do banco é devolvido |
| **G33-1** "hoje" calculado em UTC | AUSENTE | **PARCIAL — correção no PR #576** | produção tem `v_today timestamptz := (now() AT TIME ZONE 'America/Sao_Paulo')::date`; o cast `date → timestamptz` usa o fuso da **sessão** (UTC), então `v_today` vira `03:00Z` = meia-noite de Brasília e `todayScrapeJobs` (`created_at >= v_today`) conta 3 h do dia anterior. #576 troca por `v_today date` + `v_day_start timestamptz := (v_today::timestamp AT TIME ZONE 'America/Sao_Paulo')` |
| **G34-1** link de pesquisa eterno | AUSENTE | **FECHADO** | `get_survey_by_token` em produção recusa `expires_at <= now()` e `attempts >= 30` antes de devolver a pesquisa |
| **Item 120** receita por moeda no dashboard | AUSENTE | **correção no PR #576** | hoje a função em produção não devolve `dealsValueByCurrency`; #576 adiciona o agregado com `COALESCE(NULLIF(upper(btrim(currency)),''),'BRL')` |

## Regra para quem for executar o plano

1. Antes de abrir migration/PR para um item de `04-qa-plano-…`, confira a linha correspondente **aqui** e
   em `docs/qa/05-PROGRESSO.md`.
2. Divergência entre os dois? Vale o que estiver **verificado em produção** — e o registro mais recente.
3. Achado marcado `AUSENTE` naquele retrato **não** é ordem de execução.
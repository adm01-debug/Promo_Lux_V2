# Edge Functions — Documentação

## Visão Geral

As edge functions rodam no Deno runtime via Lovable Cloud.

> **Cobertura real dos padrões comuns.** Números medidos em 2026-01-02 (E196) sobre
> as **79** pastas de `supabase/functions/` (sem `_shared`); a medição anterior, de
> 2026-12-14, contava 77. A cobertura continua parcial e cada item diz onde para.

- **Autenticação**: 35 funções validam o JWT do usuário com `auth.getUser()`; 34 são
  cron/worker e exigem segredo (`isCronAuthorized`); `public-api` usa `X-API-Key`; 10
  usam credencial própria (token de embed, SCIM, link assinado) ou autenticação própria.
- **CORS**: `corsPara(req)` com a origem exata em 60 funções; 12 ainda usam o
  `corsHeaders` fixo com `*`; 3 não montam CORS (webhooks, cron e integrações
  server-to-server).
- **Validação**: 18 das 79 declaram schema Zod no próprio `index.ts` (`safeParse`/`z.object`);
  as demais validam campo a campo. **Não há schema Zod para todo input.**
- **Logging**: o padrão único é `console.error`/`console.log` com prefixo `[nome]`; não há
  logger estruturado comum a todas as funções.
- **Erros**: respostas tipadas com status codes corretos (400, 401, 500) na maioria.

A relação completa, função por função com autenticação e tabelas tocadas, está na
seção **Tabela das demais funções** no fim deste arquivo.

---

## ai-agent

**Endpoint**: `POST /functions/v1/ai-agent`

### Descrição
Chat IA contextualizado com dados do banco do usuário. Usa Lovable AI Gateway (Gemini 2.5 Flash).

### Request
```json
{
  "message": "Quais empresas têm score acima de 80?"
}
```

### Headers
```
Authorization: Bearer <jwt>
Content-Type: application/json
```

### Contexto injetado automaticamente
- Total de empresas e enriquecidas
- Top 10 empresas por IPC score
- Últimas 5 empresas adicionadas
- Distribuição por setor
- Critérios IPC ativos
- Contagem de workflows e jobs

### Response
```json
{
  "reply": "📊 Você tem 12 empresas com score acima de 80..."
}
```

### Validação
| Campo     | Tipo   | Restrição          |
|-----------|--------|--------------------|
| `message` | string | min 1, max 2000    |

---

## gmaps-proxy

**Endpoint**: `/functions/v1/gmaps-proxy?action=<action>`

### Ações

#### `GET ?action=list`
Lista jobs de raspagem. Sincroniza status com API externa.

**Response**:
```json
{
  "jobs": [...],
  "api_online": true
}
```

#### `POST ?action=create`
Cria novo job de raspagem.

**Body**:
```json
{
  "name": "Restaurantes SP",
  "keywords": ["restaurante", "bar"],
  "lang": "pt",
  "zoom": 15,
  "lat": "-23.55",
  "lon": "-46.63",
  "radius": 10000,
  "depth": 1,
  "email": true,
  "fast_mode": false
}
```

| Campo       | Tipo      | Default       | Restrição           |
|-------------|-----------|---------------|---------------------|
| `name`      | string    | —             | 1–255 chars         |
| `keywords`  | string[]  | —             | 1–20 items, 1–200 chars cada |
| `lang`      | string    | `"pt"`        | 2–5 chars           |
| `zoom`      | int       | `15`          | 1–21                |
| `lat`       | string    | `"0"`         | max 30 chars        |
| `lon`       | string    | `"0"`         | max 30 chars        |
| `radius`    | int       | `10000`       | 100–100.000         |
| `depth`     | int       | `1`           | 1–10                |
| `email`     | boolean   | `true`        |                     |
| `fast_mode` | boolean   | `false`       |                     |
| `max_time`  | int       | `480000000000`| positivo            |
| `proxies`   | string[]  | `[]`          | max 10              |

#### `DELETE ?action=delete&id=<uuid>`
Remove job do banco e da API externa.

#### `POST ?action=sync-results`
Baixa resultados CSV da API externa, cria empresas com IPC scoring, gera notificação.

**Body**:
```json
{ "job_id": "uuid" }
```

**Response**:
```json
{
  "companies_created": 45,
  "total_results": 50
}
```

---

## workflow-engine

**Endpoint**: `/functions/v1/workflow-engine?action=<action>`

### Ações

#### `GET ?action=list`
Lista workflows com seus runs.

#### `POST ?action=create`
Cria workflow.

**Body**:
```json
{
  "name": "Pipeline Restaurantes",
  "description": "Raspar e pontuar restaurantes em SP",
  "steps": [{ "type": "scrape" }, { "type": "enrich" }, { "type": "score" }],
  "config": { "keywords": ["restaurante"], "radius": 5000 }
}
```

#### `POST ?action=run`
Executa workflow em 4 etapas:

1. **Scrape** — Cria job na API externa
2. **Enrich** — Importa resultados de jobs completos
3. **IPC Score** — Pontua empresas sem score
4. **Finalize** — Calcula métricas e notifica

**Body**: `{ "workflow_id": "uuid" }`

#### `POST ?action=toggle-status`
Altera status do workflow.

**Body**:
```json
{ "workflow_id": "uuid", "new_status": "active|paused|draft" }
```

#### `DELETE ?action=delete&id=<uuid>`
Remove workflow.

---

## rls-tests

**Endpoint**: `POST /functions/v1/rls-tests`

### Descrição
Testes automatizados de Row-Level Security. Cria dois usuários temporários e valida:

1. Anon não pode ler nenhuma tabela
2. Anon não pode inserir em nenhuma tabela
3. User B não vê empresas de User A
4. User B não pode atualizar empresas de User A
5. User B não pode deletar empresas de User A
6. User A pode ver próprias empresas
7. Isolamento cross-table (workflows)
8. Isolamento de profiles

Cleanup automático dos dados de teste após execução.

**Quem pode chamar (A-002, 17/12/2026):** só **administrador de plataforma**
(`public.user_roles`, conferido por `has_role`) ou o agendador. Antes bastava ser
admin de qualquer organização — e como qualquer pessoa cria a própria empresa e
vira admin dela, qualquer conta nova disparava a rota, que cria e apaga usuários
e organizações **reais** com `service_role`. A senha das contas temporárias
passou a ser aleatória por execução (era fixa no código). No painel
(Configurações › Verificação de RLS), a recusa aparece explicada em vez da
mensagem genérica da Supabase.

### Response
```json
{
  "allPassed": true,
  "total": 25,
  "passed": 25,
  "failed": 0,
  "results": [...]
}
```

---

## public-api

**Endpoint**: `GET|POST|PATCH|DELETE /functions/v1/public-api/<recurso>`

API REST que integrações externas consomem, autenticada por `X-API-Key`
(escopo `write` obrigatório para gravar).

### Idempotência das gravações (etapa 165)

`POST`, `PATCH` e `DELETE` aceitam o cabeçalho opcional **`Idempotency-Key`**
(até 255 caracteres, único por operação):

- **primeira vez** — a requisição é executada e a resposta fica guardada em
  `public.idempotency_keys` por `(user_id, key)`;
- **reenvio com a mesma chave** — devolve a resposta guardada, com
  `x-idempotency-hit: true`, sem criar um segundo registro;
- **reenvio enquanto a primeira está em curso** — `409` com `Retry-After`
  (a chave é reservada antes da gravação, então duas requisições simultâneas
  não gravam duas vezes);
- **gravação recusada** (400/404/405) — a chave é liberada, e o cliente pode
  corrigir o corpo e tentar de novo com a mesma chave;
- **sem o cabeçalho** — comportamento anterior, inalterado.

```bash
curl -X POST "$SUPABASE_URL/functions/v1/public-api/companies" \
  -H "X-API-Key: lux_..." \
  -H "Idempotency-Key: 7f1c...-uuid" \
  -H "Content-Type: application/json" \
  -d '{"name":"Empresa X"}'
```

### Relatórios agregados (gap F8)

`GET /functions/v1/public-api/reports/<relatório>` devolve os mesmos números da
aba Analytics do app, prontos, escopados pela organização da chave e sem exigir
que o integrador baixe a base para somar do lado dele. Leitura paginada no
servidor (além das 1000 linhas por página do PostgREST), então o total não
trunca em base grande.

Relatórios disponíveis:

| Relatório | Conteúdo |
| --- | --- |
| `summary` | contadores de empresas, raspagens, workflows e campanhas, IPC médio |
| `funnel` | etapas do funil (prospects → enviados → abertos → respondidos → reuniões) e as taxas de cada etapa |
| `sectors` | empresas e IPC médio por setor |
| `sources` | empresas e IPC médio por origem do dado |
| `campaigns` | uma linha por campanha com taxas de abertura, resposta e reunião |
| `scrapes` | jobs de raspagem agrupados por status |
| `workflows` | workflows agrupados por status, leads processados/qualificados e taxa |

```bash
curl "$SUPABASE_URL/functions/v1/public-api/reports/funnel" \
  -H "X-API-Key: lux_..."
```

Respostas: `200` com `{ "data": ... }`; `401` chave inválida; `404` relatório
desconhecido (a mensagem lista os válidos); `429` quota da janela de 1h; `500`
quando a leitura no banco falha. O relatório é somente leitura: não exige escopo
`write`.

---

## profile-avatar

**Endpoint**: `POST /functions/v1/profile-avatar`

### Descrição
Grava ou remove a foto de perfil do usuário que está logado (F25). O bucket
`avatars` não tem policy em `storage.objects` (ver a migration
`20261216040000_avatar_perfil_f25.sql`), então a escrita acontece aqui com
`service_role` — a chave nunca chega ao navegador. Sempre atua sobre o usuário
do próprio JWT: nenhum id vem do corpo.

### Request
```json
{
  "action": "upload",
  "contentType": "image/png",
  "base64": "<conteúdo do arquivo em base64>"
}
```
```json
{ "action": "remove" }
```

### Headers
```
Authorization: Bearer <jwt>
Content-Type: application/json
```

### Validação
| Campo         | Regra                                                        |
| ------------- | ------------------------------------------------------------ |
| `action`      | `upload` ou `remove`                                          |
| `contentType` | `image/png`, `image/jpeg` ou `image/webp`                     |
| `base64`      | obrigatório no upload; tamanho decodificado até 2 MB          |
| conteúdo      | a assinatura real do arquivo tem de bater com o tipo declarado |

### Response
```json
{ "avatarUrl": "https://<projeto>.supabase.co/storage/v1/object/public/avatars/<uid>/avatar.png?v=1734..." }
```
```json
{ "removed": true }
```

Códigos de erro: `400` (`json_invalido`, `action_invalida`, `arquivo_ausente`,
`arquivo_vazio`, `base64_invalido`), `401` sem sessão, `404`
(`perfil_nao_encontrado`), `405` fora de `POST`, `413` (`arquivo_muito_grande`),
`415` (`tipo_nao_suportado`, `conteudo_nao_confere_com_tipo`), `500`
(`falha_ao_processar_avatar`).

### Cliente
`src/components/lux/settings/AvatarUploader.tsx` (Configurações → Conta) valida
tipo e tamanho antes de chamar (feedback imediato), grava `profiles.avatar_url`
pela função e sincroniza `user_metadata.avatar_url` para o Header refletir a
troca sem novo deploy.

---

## Tabela das demais funções

As funções abaixo existiam no código mas não tinham entrada neste manual
(achado A-176 da auditoria: 6 de 79 documentadas). O levantamento foi
gerado a partir do próprio `index.ts` de cada pasta em 2026-01-02, na E196.

**Autenticação** é o que o código verifica: `segredo de cron` significa que a função
só aceita chamada com o segredo (`isCronAuthorized`), `JWT do usuário` valida
o token com `auth.getUser()`, `chave de API` lê `X-API-Key`.

| Função | Linhas | Autenticação | Tabelas tocadas |
| --- | --- | --- | --- |
| `admin-list-companies` | 147 | JWT do usuario | `companies`, `organization_members`, `organizations` |
| `audit-stream-runner` | 253 | segredo de cron | `audit_log_streams` |
| `auth-rate-limit` | 140 | protegida pelo gateway; funcao publica por desenho | - |
| `bi-embed` | 130 | token de embed (sem JWT, por desenho) | - |
| `calendar-sync` | 493 | JWT do usuario | `deal_task_calendar_links`, `deal_tasks`, `email_accounts` |
| `campaign-dispatch` | 1211 | segredo de cron | `campaign_messages`, `campaign_recipients`, `campaigns`, `companies`, `consentimento_atual`, `email_accounts` |
| `campaign-enqueue-recipients` | 174 | JWT do usuario | `campaign_recipients`, `campaigns`, `companies`, `email_suppressions`, `stakeholders` |
| `circuit-breaker-alerts` | 116 | segredo de cron | - |
| `cnpj-enrich` | 244 | JWT do usuario | `cnpj_enrich_cache`, `cnpj_enrich_queue` |
| `cnpj-enrich-worker` | 223 | segredo de cron | `cnpj_enrich_cache`, `cnpj_enrich_queue` |
| `cnpj-settings-status` | 75 | JWT do usuario | `cnpj_enrich_cache`, `cnpj_enrich_queue`, `cnpj_enrich_rate_state` |
| `conversation-intel` | 212 | JWT do usuario | `companies`, `deal_activities`, `deals`, `organization_members` |
| `deliverability-check` | 296 | JWT do usuario | - |
| `dlq-alerts` | 167 | segredo de cron | `dlq_alert_history`, `dlq_alert_settings`, `dlq_health_snapshots`, `notifications`, `organization_members` |
| `email-oauth-callback` | 173 | JWT do usuario | `email_accounts`, `oauth_state_nonces` |
| `email-oauth-connect` | 188 | JWT do usuario | `oauth_state_nonces` |
| `email-oauth-disconnect` | 128 | JWT do usuario | `audit_logs`, `email_accounts` |
| `email-poll-replies` | 438 | segredo de cron | `email_accounts`, `email_sync_log`, `organization_members` |
| `email-unsubscribe` | 179 | token opaco no link (por desenho) | `campaign_recipients`, `email_suppressions` |
| `email-verify` | 593 | JWT do usuario | `lusha_contacts` |
| `email-writer-bulk` | 373 | JWT do usuario | `campaign_recipients`, `campaigns`, `companies`, `email_templates`, `organization_members` |
| `error-report` | 129 | JWT do usuario | `client_error_reports`, `organization_members` |
| `export-scrape-job` | 239 | JWT do usuario | `job_exports`, `scrape_jobs`, `scrape_results` |
| `extension-ingest` | 319 | chave de API | - |
| `health` | 164 | segredo de cron | `health_checks`, `organizations` |
| `hubspot-sync` | 689 | segredo de cron | `companies`, `deals`, `org_integrations`, `organization_members`, `stakeholders` |
| `instagram-connection-status` | 157 | segredo de cron | - |
| `instagram-dlq-replay` | 112 | JWT do usuario | `organization_members` |
| `instagram-enqueue` | 189 | JWT do usuario | `instagram_scrape_queue`, `organization_members` |
| `instagram-worker` | 205 | segredo de cron | `instagram_scrape_dead_letter`, `instagram_scrape_queue`, `instagram_scrape_results` |
| `instagram-worker-health` | 128 | segredo de cron | `instagram_scrape_dead_letter`, `instagram_scrape_queue`, `organization_members` |
| `lead-score-ai` | 189 | JWT do usuario | `companies`, `deals`, `intent_signals`, `lead_scores`, `organization_members`, `stakeholders` |
| `lusha-cookie-health` | 195 | JWT do usuario | - |
| `lusha-decision-makers` | 873 | JWT do usuario | `lusha_contacts`, `organization_members` |
| `lusha-reveal` | 390 | JWT do usuario | - |
| `lusha-search` | 658 | JWT do usuario | `audit_logs`, `lusha_contacts`, `lusha_search_sessions`, `notifications`, `organization_members` |
| `message-send` | 382 | segredo de cron | `message_logs`, `profiles` |
| `news-signals-collect` | 289 | segredo de cron | `companies`, `intent_signals`, `organization_members` |
| `oracle-cookies-preflight` | 228 | JWT do usuario | `automation_execution_logs` |
| `oracle-enrich-contact` | 463 | JWT do usuario | `enrichment_provider_pricing`, `enrichment_provider_runs`, `lusha_contacts` |
| `oracle-pull-crm` | 187 | JWT do usuario | `deal_stages`, `lusha_contacts` |
| `oracle-push-crm` | 255 | JWT do usuario | `lusha_contacts`, `stakeholders` |
| `oracle-search-decisors` | 818 | JWT do usuario | `companies`, `lusha_contacts`, `lusha_search_sessions` |
| `org-violation-alerts` | 272 | segredo de cron | `notifications`, `org_violation_alerts`, `organization_members`, `webhook_deliveries`, `webhooks` |
| `pg-net-watchdog` | 96 | segredo de cron | `notifications`, `pg_net_health_snapshots`, `user_roles` |
| `pipedrive-sync` | 240 | segredo de cron | `companies`, `org_integrations`, `organization_members` |
| `push-send` | 180 | segredo de cron | `organization_members`, `push_subscriptions` |
| `qa-ingest-run` | 248 | JWT do usuario | `qa_ingest_tokens`, `qa_test_runs`, `user_roles` |
| `reaper-alerts` | 206 | segredo de cron | `notifications`, `qa_reaper_runs`, `reaper_alert_history`, `reaper_alert_settings`, `user_roles` |
| `retry-policy-tuner` | 159 | segredo de cron | `automation_execution_logs`, `retry_policy_advisories`, `web_scrape_queue` |
| `salesforce-sync` | 253 | segredo de cron | `companies`, `org_integrations`, `organization_members` |
| `scim` | 455 | Bearer token do SCIM (`scim_token`) | `organization_members` |
| `scrape-queue-worker` | 552 | segredo de cron | `feature_flags`, `scrape_jobs` |
| `send-scheduled-reports` | 441 | segredo de cron | `campaign_events`, `companies`, `deals`, `scheduled_report_runs`, `scheduled_reports` |
| `sla-alerts` | 146 | segredo de cron | `notifications`, `sla_alert_history`, `sla_alert_settings`, `user_roles` |
| `sla-auto-tune` | 158 | segredo de cron | `notifications`, `organization_members`, `sla_autotune_runs`, `user_roles` |
| `sync-espelho` | 496 | segredo de cron | `mirror_carriers`, `mirror_origins`, `mirror_suppliers`, `user_roles` |
| `system-recovery-status` | 63 | JWT do usuario | - |
| `technographics-detect` | 244 | JWT do usuario | `companies`, `intent_signals`, `organization_members` |
| `track-click` | 101 | token opaco no link (por desenho) | `campaign_events` |
| `track-open` | 74 | token opaco no link (por desenho) | - |
| `vault-cookie-health` | 240 | segredo de cron | `organization_members` |
| `web-dlq-replay` | 111 | JWT do usuario | `organization_members` |
| `web-scrape-discover` | 271 | segredo de cron | `organization_members`, `web_scrape_queue` |
| `web-scrape-enqueue` | 169 | JWT do usuario | `organization_members`, `web_scrape_queue` |
| `web-scrape-extract` | 138 | JWT do usuario | `feature_flags`, `web_scrape_queue`, `web_scrape_results` |
| `web-scrape-status` | 61 | exige `Authorization` (401 sem ele) | `web_scrape_queue`, `web_scrape_results` |
| `web-scrape-worker` | 439 | segredo de cron | `automation_execution_logs`, `feature_flags`, `robots_cache`, `web_scrape_results` |
| `webhook-dispatcher` | 334 | segredo de cron | `webhook_deliveries`, `webhooks` |
| `mcp` | 242 | token proprio | `companies`, `lusha_contacts`, `scrape_jobs` |
| `mcp-query` | 385 | segredo de cron | `audit_logs` |
| `prune-job-exports` | 296 | segredo de cron | `job_exports` |
| `purge-soft-deleted` | 60 | segredo de cron | - |

Total de pastas em `supabase/functions` (sem `_shared`): **79**.

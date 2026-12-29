# Integrações externas — referência para agentes

Ler antes de mexer em raspagem, enriquecimento, CRM, envio de mensagem ou e-mail, agenda. Esta página é o
resumo operacional; `docs/estado/04-integracoes.md` é o retrato histórico de 2026-08-16.

**Regra geral:** chave de provedor só em secret da edge function (`Deno.env.get`), nunca no front. Toda
chamada externa passa por `supabase/functions/_shared/` — há cliente dedicado por provedor; não crie um
`fetch` solto na função de entrada. Saída para host externo passa pelo `_shared/ssrf-guard.ts`.
URL que **o usuário cadastra** (webhook, site a raspar) não basta checar uma vez: use
`fetchSemSairParaRedeInterna` (mesmo arquivo), que revalida cada salto do redirecionamento — `fetch` com o
padrão `follow` deixa um host público redirecionar para `169.254.169.254` (A-007, 17/12/2026).

## Quem está vivo de verdade

Fonte: código desta branch e retrato do projeto oficial de **2026-12-27** (`docs/contexto/supabase/`,
`cron.md` e `stats.md`, branch `contexto`). "Vazia" = tabela sem linhas naquele retrato; contagens mudam,
então reconfira antes de afirmar.

| Integração | Código | Estado no retrato |
|---|---|---|
| **Supabase** | `src/integrations/supabase/`, credenciais via `Deno.env.get` nas edges | ✅ vivo |
| **Google Maps via Omkar (raspagem)** | `gmaps-proxy`, `scrape-queue-worker`, `_shared/gmaps-mapper.ts`, `_shared/omkar-gmaps-config.ts` | ✅ rotinas `sync-gmaps-jobs` e `process-scrape-queue` ativas; `scrape_jobs` e `scrape_results` com linhas |
| **Google Places (pago, reserva)** | `_shared/places-fallback.ts`, chamado por `gmaps-proxy`, `scrape-queue-worker` e `workflow-engine` (`execucao.ts`); o diagnóstico do `health` (só com credencial de rotina) também faz uma consulta direta. Chave `GOOGLE_MAPS_API_KEY`; a flag `use_places_api_new` (lida no `gmaps-proxy`) faz a raspagem ir direto à Places | custo por consulta; a geocodificação do mapa usa Nominatim (`gmaps-proxy`) |
| **Lusha** | `lusha-search`, `lusha-reveal`, `lusha-decision-makers`, `lusha-cookie-health`, `_shared/lusha-client.ts`, `docs/LUSHA-INTEGRATION.md` | 🟨 `lusha_contacts` com linhas; `lusha_credit_usage_log` e `lusha_dm_search_history` vazias |
| **Cofre de cookies** (`supabase.atomicabr.com.br`) | `_shared/cookies.ts`, `lusha-search`, `vault-cookie-health` | rotina `vault-cookie-health-daily` ativa |
| **LeadContact** | `_shared/leadcontact-client.ts`, chamado por `oracle-enrich-contact` | NÃO VERIFICADO em produção |
| **Apollo.io** | `_shared/apollo-client.ts`, chamado por `oracle-search-decisors` | `apollo_search_cache` vazia |
| **CNPJá (Receita Federal)** | `cnpj-enrich`, `cnpj-enrich-worker`, `cnpj-settings-status` | 🟨 rotina `cnpj-enrich-worker-every-2min` ativa; `cnpj_enrich_queue` com linhas, `cnpj_enrich_cache` vazia |
| **HikerAPI (Instagram)** | `instagram-worker`, `-enqueue`, `-worker-health`, `-dlq-replay`, `_shared/hiker-client.ts`; tela em Monitoramento | 🟨 rotina `instagram-worker-1min` ativa; `instagram_scrape_queue` e `instagram_scrape_results` vazias |
| **Bright Data / Apify** | `instagram-connection-status` (só diagnóstico de credencial), `_shared/apify-gateway.ts` (modo simulado) | não fazem raspagem |
| **Raspagem web nativa** | `web-scrape-discover`, `-enqueue`, `-worker`, `-extract` | 🟨 rotina `web-scrape-worker-30s` ativa; `web_scrape_queue` vazia |
| **Modelo de IA** (padrão: Lovable AI Gateway, Gemini) | `_shared/llm-config.ts` (`AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`/`LOVABLE_API_KEY`): `ai-agent`, `email-writer-bulk`, `lead-score-ai`, `conversation-intel`, `web-scrape-extract` | 🟨 `agent_chat_messages` vazia |
| **Funil próprio** (CRM interno) | `oracle-push-crm`, `oracle-pull-crm`, `_shared/crm-funil.ts` | sem chamada externa |
| **HubSpot, Salesforce, Pipedrive** | `hubspot-sync`, `salesforce-sync`, `pipedrive-sync`; chave por organização em `org_integrations` | 🟦 rotina `crm-sync-6h` ativa; `org_integrations` vazia (nenhum conectado) |
| **WhatsApp Cloud API / Twilio SMS** | `message-send` | 🟦 rotina `message-dispatch-5min` ativa; `message_channels` e `message_logs` vazias |
| **E-mail Gmail / Microsoft (OAuth)** | `email-oauth-connect`/`-callback`/`-disconnect`, `campaign-dispatch`, `email-poll-replies` | 🟦 `email_accounts` vazia |
| **Agenda Google / Outlook** | `calendar-sync` | 🟦 rotina `calendar-sync-30min` ativa; `deal_task_calendar_links` vazia |
| **Web Push** | `push-send` (`VAPID_*`) | 🟦 `push_subscriptions` vazia |
| **Espelho de fornecedores e transportadoras** | `sync-espelho` (`SINGU_*`, `DP_*`) | ✅ rotina `sync-espelho-6h` ativa; tabelas `mirror_*` com linhas |
| **Notícias (sinais de intenção)** | `news-signals-collect` (Google Notícias) | rotina `news-signals-collect-daily` ativa |
| **Webhooks de saída** | `webhook-dispatcher`, `lux/integrations/WebhooksPanel.tsx` | 🟦 rotina `webhook-dispatcher-1min` ativa; `webhooks` vazia |
| **API pública REST (LUX como provedor)** | `public-api`, `public-api/openapi.ts`, `ApiDocsCard.tsx`; extensão do Chrome entra por `extension-ingest` | `api_keys` e `api_request_logs` com linhas (inclui o teste agendado) |

Antes de dizer "a integração X funciona", confira a tabela de evidência dela no retrato. Secret configurado
+ código presente **não** é prova de tráfego.

## Modo mock

Teto de gasto por organização (`public.check_org_credit_budget` ← `_shared/org-credit-budget.ts`): conferido
antes da chamada paga em `lusha-reveal`, `lusha-decision-makers` e `oracle-search-decisors` (A-063). Falha de
verificação recusa a chamada — teto que falha abrindo não é teto. Só conta consumo do provedor `lusha`
(`lusha_credit_usage_log`); LeadContact tem custo registrado em `enrichment_provider_runs`, sem teto, e
`lusha-search` segue sem portão. O endpoint `mcp` não faz chamada paga nenhuma (zero `fetch(`), medido em 2026-12-17.

`APIFY_MOCK_MODE`, `APIFY_MOCK_FAULTS` e `HIKER_MOCK_MODE` existem para testar sem gastar crédito
(`docs/apify-mock-mode.md`). O `edge-tests-daily.yml` já roda com os três ligados. **Nunca** ligue mock em
produção nem desligue para "testar de verdade" sem o dono: cada chamada real é custo.

## Testes Deno × Vitest

Todo teste de edge function vai em `supabase/functions/**/__tests__/*.test.ts` e roda no Vitest (projeto
`edge` em `vitest.config.ts`), na verificação obrigatória. Os escritos com `Deno.test` rodam pela ponte em
`_shared/__tests__/_shims/` e também no `deno test` do `edge-tests-daily.yml`, que pula os arquivos que citam
o Vitest. Asserção nova do std precisa existir na ponte. A guarda `testes-de-edge-em-toda-pr.test.ts` reprova
`Deno.test` fora desse caminho; só `rls-tests/` fica de fora (depende de Supabase local).

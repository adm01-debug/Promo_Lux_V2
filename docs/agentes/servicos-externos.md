# Integrações externas — referência para agentes

Ler antes de mexer em raspagem, enriquecimento, envio de e-mail ou push de lead. O estado medido de cada
integração (com contagem de linhas nas tabelas de evidência) está em `docs/estado/04-integracoes.md` — esta
página é o resumo operacional.

**Regra geral:** chave de provedor só em secret da edge function (`Deno.env.get`), nunca no front. Toda
chamada externa passa por `supabase/functions/_shared/` — há cliente dedicado por provedor; não crie um
`fetch` solto na função de entrada. Saída para host externo passa pelo `_shared/ssrf-guard.ts`.
URL que **o usuário cadastra** (webhook, site a raspar) não basta checar uma vez: use
`fetchSemSairParaRedeInterna` (mesmo arquivo), que revalida cada salto do redirecionamento — `fetch` com o
padrão `follow` deixa um host público redirecionar para `169.254.169.254` (A-007, 17/12/2026).

## Quem está vivo de verdade

| Integração | Código | Estado medido |
|---|---|---|
> **Retrato de 2026-01-02.** As contagens de código abaixo (`N arquivos`, número de funções) foram
> medidas nesta data e envelhecem; para o estado do banco use `docs/contexto/supabase/` (branch `contexto`).
> Bitrix24 **não** é mais integração viva: o funil próprio substituiu o CRM e a edge `oracle-push-bitrix` foi
> removida. O que sobrou com o nome são campos legados (`bitrix_card_id`, `bitrix_user_id`) que as edges
> **aceitam e ignoram** para não quebrar chamador antigo — não há chamada ao Bitrix. `gmaps-places-search`
> também não existe mais — a busca do Google passa só por `gmaps-proxy`.

| **Supabase** | `src/integrations/supabase/`, credenciais via `Deno.env.get` nas edges | ✅ vivo — números atuais de tabelas/policies/crons em `docs/contexto/supabase/` |
| **Webhooks de saída** | `webhook-dispatcher/index.ts`, `lux/integrations/WebhooksPanel.tsx` | ✅ vivo — `webhook_deliveries` com 63 entregas |
| **Google Maps via Omkar (raspagem)** | `gmaps-proxy/index.ts`, `_shared/gmaps-mapper.ts`, `_shared/omkar-gmaps-config.ts`, `GMAPS_PROVIDER` | 🟨 cron 28 com 24.919 sucessos, mas **`scrape_results` = 0**: o resultado bruto não é persistido |
| **Lusha** | 53 arquivos: `lusha-search`, `lusha-reveal`, `lusha-decision-makers`, `_shared/lusha-client.ts`, `_shared/lusha-departments.ts`, `docs/LUSHA-INTEGRATION.md` | 🟨 **a única externa com dado real** (`lusha_contacts` = 12), mas `lusha_credit_usage_log` e `lusha_dm_search_history` = 0 — crédito e histórico não gravam |
| **CNPJá (Receita Federal)** | `cnpj-enrich`, `cnpj-enrich-worker`, `cnpj-settings-status`, tela `/settings/cnpj` | 🟨 cron 17 com 12.460 sucessos e **as 3 tabelas de fila/cache/rate com 0 linhas** — worker queima recurso sem enriquecer |
| **Lovable AI Gateway (Gemini)** | `ai-agent/index.ts`, `LOVABLE_API_KEY` (6 pontos), `AIAgentView` | 🟨 `agent_chat_messages` = 0 — nenhuma conversa persistida |
| **Gmail / Microsoft OAuth** | `email-oauth-connect`/`-callback`/`-disconnect`, `sendGmail()` e `sendOutlook()` em `campaign-dispatch` | 🟨 `email_accounts` = 0 — o envio nunca teve remetente |
| **API pública REST (LUX como provedor)** | `public-api/index.ts`, `public-api/openapi.ts`, `ApiDocsCard.tsx` | 🟨 `api_keys` = 0 e `api_request_logs` = 0 |
| **Apollo.io** | `_shared/apollo-client.ts`, `apollo-cache.ts`, `apollo-departments.ts` | 🟦 consumido só por `oracle-search-decisors`; caches vazios |
| **Apify** | `_shared/apify-gateway.ts` + fixtures, `docs/apify-mock-mode.md` | 🟦 consumidores (`instagram-connection-status`, `instagram-worker-health`) **sem chamador** |
| **HikerAPI (Instagram)** | `instagram-worker`, `-enqueue`, `-worker-health`, `-dlq-replay`, `_shared/hiker-client.ts` | 🟦 **nenhum cron, nenhum chamador**; `instagram_scrape_*` com 0 linhas |

Antes de dizer "a integração X funciona", confira a tabela de evidência dela em
`docs/estado/04-integracoes.md`. Secret configurado + código presente **não** é prova de tráfego.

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

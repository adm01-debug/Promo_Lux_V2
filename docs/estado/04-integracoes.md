# Dimensão 4 — Integrações

> Anexo de [`../ESTADO_ATUAL.md`](../ESTADO_ATUAL.md) · Commit `890c18d` · 2026-08-16
>
> ## ⚠️ DOCUMENTO HISTÓRICO — SUPERADO EM 2026-12-05
>
> O texto abaixo é a fotografia de **2026-08-16**. **2 dos 7 itens** da seção "construídas e desligadas"
> já não se sustentam (item 14 — Instagram agora tem cron ativo; item 16 — o tracking de e-mail foi ligado
> ao `campaign-dispatch`). O restante foi remedido contra produção em 2026-12-05 — ver a tabela de
> correções no início da §4. Para o estado atual do sistema, use [`../ESTADO_ATUAL.md`](../ESTADO_ATUAL.md).

> Cobre **integrações implementadas, parciais, construídas-e-desligadas e apenas sugeridas em documentação**.

**Método:** três varreduras cruzadas — (1) inventário de 100% dos `Deno.env.get("...")` em `supabase/functions/` (37 variáveis distintas), (2) rastreio de cada cliente em `_shared/` até seu consumidor, (3) tabela de evidência de tráfego real no banco.

**Total: 22 itens** — ✅ 2 · 🟨 7 · 🟦 13 · ⬛ 0

> ⚠️ **Nenhuma integração externa foi chamada ao vivo.** O estado abaixo é inferido de código + secrets + tabelas de evidência. Onde não há tabela que comprove tráfego, está marcado.

---

## 1. Inventário de secrets consumidos pelas Edge Functions

Base factual de tudo o que segue. Ocorrências de `Deno.env.get`:

| Integração | Variáveis | Ocorrências |
|---|---|---:|
| Supabase (interno) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_EXTERNAL_URL`, `SUPABASE_EXTERNAL_ANON_KEY`, `EXTERNAL_VAULT_ANON_KEY` | 152 |
| Lovable AI | `LOVABLE_API_KEY` | 6 |
| Microsoft OAuth | `MS_OAUTH_CLIENT_ID`, `MS_OAUTH_CLIENT_SECRET` | 9 |
| Google OAuth | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | 9 |
| CNPJá | `CNPJA_API_KEY`, `CNPJA_LIMIT_RPM`, `CNPJA_OPEN_LIMIT_RPM`, `CNPJ_WORKER_BATCH` | 10 |
| Lusha | `LUSHA_API_KEY`, `LUSHA_DAILY_QUOTA` | 3 |
| Apify | `APIFY_API_KEY`, `APIFY_TOKEN`, `APIFY_MOCK_MODE`, `APIFY_MOCK_FAULTS` | 6 |
| HikerAPI | `HIKER_API_KEY`, `HIKER_MOCK_MODE`, `INSTAGRAM_WORKER_BATCH` | 5 |
| Apollo | `APOLLO_API_KEY` | 2 |
| Bitrix24 | `BITRIX_WEBHOOK_BASE` | 2 |
| Google Maps | `GOOGLE_MAPS_API_KEY`, `GMAPS_PROVIDER`, `GMAPS_OMKAR_BASE_URL`, `GMAPS_OMKAR_API_KEY` | 4 |
| BrightData | `BRIGHTDATA_API_TOKEN` | 1 |
| Tracking | `TRACKING_SIGNING_SECRET` | 2 |
| Operacional | `QA_INGEST_TOKEN`, `APP_ENV` | 2 |

---

## 2. ✅ IMPLEMENTADO_TOTAL (2)

| # | Integração | Evidência de código | Evidência de uso real |
|---:|---|---|---|
| 1 | **Supabase / Lovable Cloud** (Auth, Postgres, Realtime, Storage) | `src/integrations/supabase/` (11 arq · 7.383 L), `withOrg.ts` | `auth.users` 8 · 95 tabelas · 255 policies · 30 cron jobs · 181 MB |
| 2 | **Webhooks de saída** | `supabase/functions/webhook-dispatcher/index.ts` (184 L), `lux/integrations/WebhooksPanel.tsx` | `webhooks` 1 · **`webhook_deliveries` 63 entregas** |

---

## 3. 🟨 IMPLEMENTADO_PARCIAL (7)

| # | Integração | Código | O que **exatamente** falta |
|---:|---|---|---|
| 3 | **Lovable AI Gateway** (Gemini) | `LOVABLE_API_KEY` em 6 pontos; `ai-agent/index.ts` (200 L); `AIAgentView` (10 refs) | `agent_chat_messages` = **0 linhas**. Nenhuma conversa persistida — a integração pode responder, mas não há registro de nenhum uso |
| 4 | **Google Maps (scraping via Omkar)** | `gmaps-proxy/index.ts` (711 L), `_shared/gmaps-mapper.ts`, `_shared/omkar-gmaps-config.ts`, `GMAPS_PROVIDER` | Funciona: cron 28 com 24.919 sucessos, `scrape_jobs` 1, `companies` 5. Mas **`scrape_results` = 0** — o resultado bruto nunca é persistido |
| 5 | **Gmail (OAuth)** | `email-oauth-connect/callback/disconnect`, `GOOGLE_OAUTH_CLIENT_ID/SECRET`, `sendGmail()` em `campaign-dispatch:576` | **`email_accounts` = 0**. Nenhuma conta jamais conectada; o envio nunca teve remetente |
| 6 | **Microsoft / Outlook (OAuth)** | mesmas functions, `MS_OAUTH_CLIENT_ID/SECRET`, `sendOutlook()` em `campaign-dispatch:328` | idem — `email_accounts` = 0 |
| 7 | **Lusha** | 53 arquivos. `lusha-search` (579 L), `lusha-reveal` (315 L), `lusha-decision-makers` (761 L), `_shared/lusha-client.ts`, `_shared/lusha-departments.ts`, `docs/LUSHA-INTEGRATION.md` | **A única integração externa com dado real: `lusha_contacts` = 12, `lusha_search_sessions` = 1.** Mas `lusha_credit_usage_log` = **0** e `lusha_dm_search_history` = **0** — controle de crédito e histórico de decisores não gravam |
| 8 | **CNPJá** (Receita Federal) | `cnpj-enrich` (243 L), `cnpj-enrich-worker` (209 L), `cnpj-settings-status` (74 L), `/settings/cnpj` | Cron 17 com **12.460 execuções bem-sucedidas** e `cnpj_enrich_queue`, `cnpj_enrich_cache`, `cnpj_enrich_rate_state` **todas com 0 linhas**. Worker consome recurso sem nunca ter enriquecido um CNPJ |
| 9 | **API pública REST (LUX como provedor)** | `public-api/index.ts` (251 L), `public-api/openapi.ts`, `ApiDocsCard.tsx` | `api_keys` = **0** e `api_request_logs` = **0**. **Nenhuma chave emitida, nenhuma requisição recebida** |

---

## 4. 🟦 SUGERIDO_OU_INICIADO — construídas e desligadas (7)

> ## ⚠️ DOCUMENTO HISTÓRICO — SUPERADO EM 2026-12-05
>
> Este anexo é um **retrato de 2026-08-16** (commit `890c18d`). As afirmações abaixo foram **remedidas contra a produção real em 2026-12-05** e **2 dos 7 itens desta seção mudaram**; os outros 5 foram **confirmados**. As linhas originais foram mantidas riscadas, com a correção ao lado. Não apague o histórico.
>
> | Item | O documento dizia | Medição de 2026-12-05 | Veredito |
> |---:|---|---|---|
> | 10 · Google Places | flag `use_places_api_new` = `false` | flag continua **`false`** (`feature_flags.flag_key`), `places_api_usage` = **0 linhas** | ✅ **continua válido** |
> | 11 · Apollo.io | `apollo_search_cache` = 0 | continua **0 linhas** | ✅ **continua válido** |
> | 12 · Bitrix24 | sem evidência de push | **Function no ar e ligada na UI**, mas nunca chamada: `OracleV2Panel.tsx:284` (fora do ar enquanto `oracle_v2`…), nenhuma tabela `bitrix*` existe para registrar push, `oracle_rate_limits` = **0 linhas** | ✅ **continua válido** — ver §4.1 |
> | 13 · Apify | só consumido por functions sem chamador | **FALSO hoje (parcial):** `instagram-connection-status` **tem chamador** — `InstagramConnectionPanel.tsx:87`, montado em `Monitoring.tsx:745` —, e `instagram-worker-health` também (`InstagramEnqueuePanel.tsx:50`). O que continua valendo: `apify-gateway` só expõe `getMockStats` a quem importa, então as chamadas reais (`startActorRun`/`getRunStatus`/`getDatasetItems`) **não têm quem as chame**. Prova ao vivo: `providers[apify].configured = false` | ⬛ **linha riscada — ver §4.2** |
> | 14 · HikerAPI (Instagram) | "nenhum cron, nenhum chamador" | **FALSO hoje:** existe o cron **`instagram-worker-1min`** (`* * * * *`) e está **ativo** (`cron.job.active = t`). As 3 tabelas `instagram_scrape_*` (`queue`, `results`, `dead_letter` — **não existe** `instagram_scrape_runs`) continuam com **0 linhas** — o worker roda, mas a fila está vazia | ⬛ **linha riscada — ver item 14** |
> | 15 · BrightData | só o nome da variável | **Confirmado ao vivo em produção:** `instagram-connection-status` responde `providers[brightdata].configured = false`, `primary_provider = null`, com o hint *"Defina BRIGHTDATA_API_TOKEN nos Secrets"*. A única ocorrência de `BRIGHTDATA` no código é o `Deno.env.get` em `instagram-connection-status/index.ts:51` — nenhum cliente, nenhuma chamada | ✅ **continua válido** — ver §4.2 |
> | 16 · Tracking de e-mail | "o fio está partido no meio", dispatch com zero ocorrências de track | **FALSO hoje:** `campaign-dispatch/index.ts:22` importa `applyEmailTracking`, a linha `:469` aplica as URLs assinadas, e `:841` envia **`multipart/alternative`** com HTML rastreado + `text/plain` puro de fallback. `campaign_events` = **0 linhas** (nada foi exercitado ainda, mas o código está completo) | ⬛ **linha riscada — ver item 16** |
>
> **Total:** 2 itens efetivamente corrigidos (14 e 16), **5 confirmados por medição** (10, 11, 12, 13, 15). Nenhum item ficou sem reverificação.

### 4.1 — Como os 3 itens restantes foram medidos em 2026-12-05

Chamada direta à function `instagram-connection-status` em produção, sem segredo e sem alterar nada:

```json
{"primary_provider": null,
 "providers": [
   {"provider":"hikerapi",    "configured": false, "hint":"Defina HIKER_API_KEY nos Secrets…"},
   {"provider":"brightdata",  "configured": false, "hint":"Defina BRIGHTDATA_API_TOKEN nos Secrets…"}
 ]}
```

O sistema **confirma sozinho** que HikerAPI, Apify e BrightData estão desligados. Não é dedução — é a resposta da própria function.

### 4.2 Prova ao vivo (2026-12-06, produção `pttzwlbidamibjssqiqb`)

Esta seção substitui a lacuna registrada em §8 ("não sei quais secrets estão de fato
configurados"). A management API do Supabase recusou (`403: Your account does not have
the necessary privileges`), então a prova veio do lado de dentro: chamada HTTP real na
edge, que lê `Deno.env` e devolve **só booleanos** — nenhum valor de secret sai.

```json
POST /functions/v1/instagram-connection-status   → 200
{"checked_at":"2026-12-06T16:37:43.985Z","primary_provider":null,
 "providers":[
  {"provider":"hikerapi","configured":false,"mock_mode":false},
  {"provider":"brightdata","configured":false},
  {"provider":"apify","configured":false}]}
```

`configured` é `!!Deno.env.get(...)` (`instagram-connection-status/index.ts:25,55,83`),
logo o resultado é a leitura direta dos secrets: **as três credenciais não existem**.

> **Atualização 2026-12-21:** `oracle-push-bitrix` e `bitrix-pull` foram removidas (Onda 2, PR #715) e o substituto é `oracle-push-crm` / `oracle-pull-crm`. O texto abaixo é o registro da medição de 2026-12-06. Ver `docs/audits/PLANO_REMOCAO_BITRIX24.md`.

**Bitrix24 — achado novo.** `bitrix-pull` está no código e em `config.toml:30`, mas
**nunca foi deployada**. A prova é por discriminação: uma function inexistente responde
`404 {"code":"NOT_FOUND"}`; `health` responde `200`. `bitrix-pull` responde **igual à
inexistente**:

| function | http | corpo |
|---|---|---|
| `health` | 200 | `{"status":"healthy",...}` |
| `bitrix-pull` | 404 | `{"code":"NOT_FOUND","message":"Requested function was not found"}` |
| `funcao-que-nao-existe-xyz` | 404 | idêntico |

`oracle-push-bitrix` está deployada (responde `401`, e `verify_jwt = true` em
`config.toml:22`), mas não dá para saber se `BITRIX_WEBHOOK_BASE` existe por fora: a
guarda de JWT (`index.ts:100-105`) vem **antes** da de configuração (`index.ts:129`).

Estado medido do Bitrix: `oracle_rate_limits` = **0 linhas**, nenhuma tabela `bitrix*`
existe, `feature_flags.oracle_v2` = **`true`**. A ponte segue montada dos dois lados e
nunca atravessada.

**Bitrix24 (item 12).** Diferente dos outros, aqui o código e a UI estão completos:
- `OracleV2Panel.tsx:284` tem o botão de push, dentro de `LushaIntelligenceView.tsx:2003`.
- O painel é ligado pela flag `oracle_v2`, que está **`true`** em `feature_flags` (`LushaIntelligenceView.tsx:479`).
- A function `oracle-push-bitrix` responde **401** sem usuário autenticado — ou seja, está deployada e funcionando.
- **Nenhuma tabela `bitrix*` existe** e `oracle_rate_limits` tem **0 linhas**: não há registro de nenhum push bem-sucedido.

Conclusão para o item 12: **a ponte está montada dos dois lados, mas nunca foi atravessada**. Falta uma única coisa — o segredo `BITRIX_WEBHOOK_BASE`. Se ele faltar, a própria function responde `503 bitrix_not_configured` (`index.ts:129`) e registra `"BITRIX_WEBHOOK_BASE ausente"` no log. É o único dos sete itens que depende de **uma configuração** para sair de "desligado" para "funcionando".

Código real existe. Nada chega até ele.

| # | Integração | Código presente | Por que não funciona |
|---:|---|---|---|
| 10 | **Google Places API (New)** | `gmaps-places-search/index.ts` (121 L), `GOOGLE_MAPS_API_KEY`, hook `usePlacesApiUsage.ts` | Flag `use_places_api_new` = **`false`** em `feature_flags`, com `"requires_connector": "google_maps"`. `places_api_usage` = **0** |
| 11 | **Apollo.io** | `_shared/apollo-client.ts`, `_shared/apollo-cache.ts`, `_shared/apollo-departments.ts`, `APOLLO_API_KEY`, 2 suítes de teste | Consumido **só** por `oracle-search-decisors`. `apollo_search_cache` = **0**; `apollo_rate_state` = 1 (linha de inicialização). Sem evidência de uma única busca |
| 12 | **Bitrix24 (CRM)** | `oracle-push-bitrix/index.ts` (404 L), `_shared/bitrix-client.ts`, `BITRIX_WEBHOOK_BASE`, guard SSRF | Nenhuma tabela registra push bem-sucedido. **Sem evidência de que um lead tenha chegado ao Bitrix** |
| 13 | **Apify** | `_shared/apify-gateway.ts` + fixtures + testes, `docs/apify-mock-mode.md` | `APIFY_MOCK_MODE` e `APIFY_MOCK_FAULTS` presentes. Consumido por `instagram-connection-status` e `instagram-worker-health`, ambos **sem chamador** |
| 14 | **HikerAPI (Instagram)** | `instagram-worker` (197 L), `instagram-enqueue` (145 L), `instagram-worker-health` (87 L), `instagram-dlq-replay` (89 L), `_shared/hiker-client.ts`, `InstagramConnectionPanel.tsx` | ~~`HIKER_MOCK_MODE` presente. **Nenhum cron, nenhum chamador** — as menções em `InstagramConnectionPanel.tsx:226-227` são texto dentro de `<code>`, não invocação. As 3 tabelas `instagram_scrape_*` têm **0 linhas**~~ **CORRIGIDO em 2026-12-05: existe cron `instagram-worker-1min` (`* * * * *`), ativo.** As 3 tabelas `instagram_scrape_*` continuam com **0 linhas** — o worker roda a cada minuto, mas nunca houve job enfileirado |
| 15 | **BrightData** | `BRIGHTDATA_API_TOKEN` em `instagram-connection-status/index.ts` (única ocorrência) | Só o nome da variável. Sem cliente, sem chamada, sem tabela |
| 16 | **Tracking de e-mail (open/click)** | `track-open` (68 L), `track-click` (70 L), `_shared/tracking-signature.ts` (HMAC), `campaign_events`, `CampaignTrackingDrawer.tsx` | ~~**O fio está partido no meio.** `campaign-dispatch` (655 L) tem **zero** ocorrências de `track`/`pixel`/`open`/`click` e envia `text/plain` (`index.ts:592`). Ninguém gera as URLs. `campaign_events` = **0**~~ **CORRIGIDO em 2026-12-05: o fio está ligado.** `campaign-dispatch/index.ts:22` importa `applyEmailTracking`, `:469` aplica as URLs assinadas no HTML, `:841` envia `multipart/alternative` com o HTML rastreado e fallback `text/plain`. `campaign_events` = **0 linhas** — código completo, mas nenhum e-mail foi disparado depois da correção |

---

## 5. 🟦 SUGERIDO_OU_INICIADO — apenas propostas em documentação (6)

> ### 🟨 Achado lateral de 2026-12-05 — resíduo de suíte de teste em produção
>
> Ao medir as integrações apareceu algo **fora do escopo deste documento**, registrado aqui para não se perder:
>
> | Resíduo | Quantidade |
> |---|---:|
> | Contas `rls-test-*@test.local` em `/auth/users` | **6** |
> | Conta `e2e@promobrindes.com.br` | **1** |
> | Organizações `RLS Org A` / `RLS Org B` | **4** (2 pares de 2 execuções) |
>
> A única conta com papel atribuído em `user_roles` é `ti@promobrindes.com.br` (`admin`). `adm01@promobrindes.com.br`
> é conta real, ativa, confirmada e **sem papel**. `dntengcivil@gmail.com` (criada em 2026-12-04) está
> **não confirmada** e nunca fez login. Excluir ou atribuir papel é escrita de dado pessoal em produção —
> decisão do dono, não desta auditoria.
>
> **Resolvido em 2026-12-05** (decisão do dono, autorizada): os **7** resíduos de teste acima foram
> excluídos de produção — 7 contas e 6 organizações (`rls-org-a/b-*`, `e2e-test-org`), com os 21
> `audit_logs` delas (os 7.501 da Promo Brindes intactos), depois de provar que nenhuma tinha dado de
> negócio (`companies`, `campaigns`, `stakeholders`, `deals` = 0). `adm01@promobrindes.com.br` recebeu
> `admin` em `organization_members` **e** em `user_roles`. Sobram **3** contas e **1** organização
> (`Promo Brindes`). Detalhe e medição em `01-frontend.md`, nota do item 27.

Zero código. Aparecem em documentos de gap/roadmap e podem ter sido lidas como compromissos.

| # | Proposta | Onde foi sugerida | Código no repo |
|---:|---|---|:---:|
| 17 | **Firecrawl** (coleta web genérica) | `docs/AUDITORIA_FIRECRAWL.md` — documento inteiro de paridade, concluindo que *"LUX IA não cobre coleta genérica de web"* | **0 arquivos** contêm "firecrawl" fora do próprio doc |
| 18 | **Billing por seat (Stripe / Paddle)** | `docs/GAPS-ENTERPRISE.md:65` — *"Billing por seat \| Inexistente \| Stripe/Paddle com seat-based"* | **0** |
| 19 | **ZoomInfo, Hunter, Snov, Cognism, Clearbit** | `docs/GAPS-ENTERPRISE.md:110`; `docs/pesquisa-oss-linkedin-enrichment.md:51-52` | **0** |
| 20 | **SSO Enterprise (SAML / OIDC)** | `docs/AUDITORIA_FINAL_LUX_IA.md` — "Plano de Evolução", item 1 | **0** |
| 21 | **Modelos locais (Ollama)** | idem, item 2 | **0** |
| 22 | **Data Residency por organização** | idem, item 3 | **0** |

---

## 6. Falso-positivo descartado — registro do método

**"Resend" (serviço de e-mail transacional)** apareceu em 3 arquivos na varredura inicial por nome de integração. Verificação linha a linha:

```
src/components/lux/organizations/InviteSection.tsx:13  export interface ResendEntry {
src/components/lux/organizations/InviteSection.tsx:36    resendHistory: Record<string, ResendEntry[]>;
src/components/lux/organizations/InviteSection.tsx:39    handleResendInvite: (inv: Invite) => void;
```

É **reenvio de convite** (`resend invite`), não o serviço Resend. **Descartado do inventário.** Registrado aqui porque uma varredura por palavra-chave sem inspeção teria acrescentado uma integração inexistente à lista.

---

## 7. Leitura consolidada

| Faixa | Qtd | % de 22 |
|---|---:|---:|
| Entrega valor hoje, com dado comprovado | **2** | 9,1% |
| Construída, executa, mas sem lastro de dado | 7 | 31,8% |
| Construída e desligada (flag, sem chamador ou fio partido) | 7 | 31,8% |
| Só proposta em documento | 6 | 27,3% |

**Duas observações para decisão:**

1. **Lusha é a única integração externa com evidência de dado real** (12 contatos). Todas as demais — Apollo, Bitrix, Apify, Hiker, BrightData, Places API — têm cliente, secret e teste, mas **nenhuma linha de dado**. O custo de manutenção dessas 6 é real; o retorno, hoje, é zero.
2. O sistema **consome** integrações razoavelmente bem, mas **como provedor** ainda não existe: `api_keys` = 0 e `api_request_logs` = 0. A API pública documentada em a especificação servida em `/functions/v1/public-api/openapi.json` nunca foi usada por ninguém.

---

## 8. Lacunas desta dimensão

- **Nenhuma chamada real a API externa foi feita.** Não sei se as credenciais são válidas, nem se os endpoints respondem.
- ~~Não sei quais secrets estão de fato configurados~~ — **RESOLVIDO 06/12.** A management API
  continua barrada (`403`, token do CLI sem privilégio), mas a edge
  `instagram-connection-status` devolve `configured` por provider: HikerAPI, BrightData e
  Apify = **`false`**, `primary_provider` = `null` (§4.2). `BITRIX_WEBHOOK_BASE` segue
  **NÃO VERIFICADO**: a guarda de JWT de `oracle-push-bitrix` responde antes da de configuração.
- Bitrix e Apollo poderiam ter tráfego real sem tabela de evidência local (push direto sem persistir). Classifiquei como 🟦 por **ausência de prova**, conforme a regra de que célula sem evidência cai para 🟦 e nunca sobe. Se houver log externo no Bitrix mostrando leads recebidos, esta linha deve ser corrigida.
- **Clientes, fornecedores, transportadoras e colaboradores não nascem no LUX.** O dono
  definiu em 2026-12-07 que essas entidades vêm de outros dois sistemas — Singu_V2
  (`pgxfvjmuubtbowutlide`) e Departamento Pessoal V3 (`frjbfeamybqsejlvmqbl`). Nenhum dos
  dois está ligado ao LUX: `grep -rniE "\bsingu_v?[0-9]*\b|pgxfvjmuubtbowutlide|frjbfeamybqsejlvmqbl"`
  em `src/` e `supabase/` devolve **zero** linhas reais (o `grep -i singu` cru casa com
  "singular" — precisa do limite de palavra). Modelo de tabelas, armadilhas de join e o
  que falta para ligar estão em `06-fontes-de-entidades.md`.

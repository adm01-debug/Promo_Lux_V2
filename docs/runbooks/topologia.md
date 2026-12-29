# Topologia — o que existe fora do código e como remontar

Conferido em **2026-12-27** contra o código e o retrato do banco (branch `contexto`, gerado no mesmo dia).
**O repositório é público: aqui só entram nomes de segredos, nunca valores.** Valores ficam nos cofres de cada
serviço. **O roteiro de remontagem abaixo ainda não foi ensaiado** em um projeto separado (A-138).

## 1. Mapa de serviços

| Serviço                 | Para que serve                                       | Onde está / identificador                                        |
| ----------------------- | ---------------------------------------------------- | ---------------------------------------------------------------- |
| GitHub                  | Código, CI, deploy das edge functions                | `adm01-debug/Promo_Lux_V2` (público), `main` com ruleset         |
| Vercel                  | Site (front); merge em `main` publica                | `https://promo-lux-v2.vercel.app`, configuração em `vercel.json` |
| Supabase                | Banco, Auth, Storage, Realtime, edge functions, cron | projeto `pttzwlbidamibjssqiqb`                                   |
| Supabase Branching      | Aplica migration nova em produção no merge           | ver [`migrations.md`](migrations.md)                             |
| GMaps Scraper           | Raspagem do Google Maps                              | `gmaps.atomicabr.com.br`                                         |
| Cofre de cookies        | Sessões usadas por Lusha, LeadContact e LinkedIn     | outro Supabase, `supabase.atomicabr.com.br`                      |
| Bases espelhadas        | Origem da sincronização `sync-espelho`               | outros projetos Supabase (`SINGU_*`, `DP_*`)                     |
| Lusha, CNPJá, HikerAPI  | Enriquecimento de contato, CNPJ e Instagram          | APIs dos fornecedores                                            |
| Lovable AI Gateway      | Modelo de IA padrão e conectores Apify/Apollo        | `ai.gateway.lovable.dev`, `connector-gateway.lovable.dev`        |
| Google e Microsoft      | OAuth de e-mail e calendário; Google Places          | consoles de cada provedor                                        |
| Nominatim e Google News | Geocodificação e sinais de notícia                   | serviços públicos, sem chave                                     |

O app em `lux-ai-company-finder.lovable.app` é legado morto: não faz parte da topologia.

**Domínios:** o site usa o endereço `*.vercel.app` acima. Se há domínio próprio configurado no painel da
Vercel, **NÃO VERIFICADO**. A lista de origens aceitas pelas functions está em
`supabase/functions/_shared/cors.ts` (mais `CORS_EXTRA_ORIGINS`).

## 2. Contas e donos

Os nomes e e-mails das pessoas não entram aqui. A titularidade de cada conta (quem paga, quem tem acesso de
administrador e onde está o segundo fator) é **NÃO VERIFICADA** e deve ficar guardada fora do repositório:
GitHub (organização/usuário dono do repositório), Vercel (time do projeto), Supabase (organização do projeto),
cofre de cookies, fornecedores pagos (Lusha, CNPJá, HikerAPI, Lovable, Google Cloud, Microsoft).

## 3. Segredos por nome

### 3.1 Edge functions (`supabase secrets set` ou painel do Supabase)

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_PUBLISHABLE_KEY` são fornecidos
pela plataforma; os demais são cadastrados à mão. Nem todos são obrigatórios: sem a chave de um fornecedor, só
a função dele deixa de operar. Não foi verificado quais estão cadastrados hoje (a API de gestão não entra no
retrato).

| Grupo               | Nomes                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| Plataforma          | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`           |
| Chamadas de rotina  | `CRON_SERVICE_KEY`, `CRON_ANON_KEY`                                                                    |
| IA                  | `LOVABLE_API_KEY`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`                                             |
| Lusha e cofre       | `LUSHA_API_KEY`, `LUSHA_DAILY_QUOTA`, `SUPABASE_EXTERNAL_URL`, `EXTERNAL_VAULT_ANON_KEY`               |
| Cofre (nome antigo) | `SUPABASE_EXTERNAL_ANON_KEY` (usado se `EXTERNAL_VAULT_ANON_KEY` faltar)                               |
| Apify, Apollo       | `APIFY_API_KEY`, `APIFY_TOKEN`, `APOLLO_API_KEY`, `APIFY_MOCK_MODE`, `APIFY_MOCK_FAULTS`               |
| Instagram           | `HIKER_API_KEY`, `HIKER_MOCK_MODE`, `BRIGHTDATA_API_TOKEN`, `INSTAGRAM_WORKER_BATCH`                   |
| Mapas               | `GOOGLE_MAPS_API_KEY`, `GMAPS_PROVIDER`, `GMAPS_OMKAR_API_KEY`, `GMAPS_OMKAR_BASE_URL`                 |
| Geocodificação      | `NOMINATIM_USER_AGENT`                                                                                 |
| CNPJ                | `CNPJA_API_KEY`, `CNPJA_LIMIT_RPM`, `CNPJA_OPEN_LIMIT_RPM`, `CNPJ_WORKER_BATCH`                        |
| E-mail e calendário | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `MS_OAUTH_CLIENT_ID`, `MS_OAUTH_CLIENT_SECRET` |
| Rastreio de e-mail  | `TRACKING_SIGNING_SECRET`, `PUBLIC_SUPABASE_URL`                                                       |
| Aviso no navegador  | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`                                               |
| Espelho             | `SINGU_SUPABASE_URL`, `SINGU_SECRET_KEY`, `DP_SUPABASE_URL`, `DP_SECRET_KEY`                           |
| Acesso técnico e QA | `MCP_SECRET`, `MCP_ALLOWED_ORIGINS`, `QA_INGEST_TOKEN`, `APP_ENV`, `CORS_EXTRA_ORIGINS`                |

A lista sai do código; para conferir se um nome novo ficou de fora:

```bash
rg -oN 'Deno.env.get\("([A-Z_]+)' -r '$1' supabase/functions | sed 's/.*://' | sort -u
```

(`AI_*` são lidos por `_shared/llm-config.ts` sem a forma `Deno.env.get("...")`.) O servidor MCP
(`supabase/functions/mcp`) lê `SUPABASE_PUBLISHABLE_KEY` por `process.env`.

Segredos que **não** são variável de ambiente, porque o usuário os cadastra pelo app e ficam no banco: tokens
OAuth das caixas de e-mail, credenciais dos canais de mensagem, chaves da API pública e segredos de webhook.

### 3.2 Vault do banco (usado pelas rotinas)

| Nome                        | Uso                                                                    |
| --------------------------- | ---------------------------------------------------------------------- |
| `SUPABASE_URL`              | endereço que `public.chamar_edge` usa para chamar as functions         |
| `SUPABASE_SERVICE_ROLE_KEY` | cabeçalho das chamadas das rotinas                                     |
| `PUBLIC_API_SMOKE_KEY`      | chave de API usada pelas rotinas de aquecimento e teste da API pública |

### 3.3 GitHub Actions (Settings → Secrets and variables; Environments `staging` e `Production`)

| Tipo     | Nomes                                                                                |
| -------- | ------------------------------------------------------------------------------------ |
| secrets  | `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_DB_URL` (só leitura)      |
| secrets  | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`     |
| secrets  | `E2E_USER_A_EMAIL`, `E2E_USER_A_PASSWORD`, `E2E_USER_B_EMAIL`, `E2E_USER_B_PASSWORD` |
| variável | `SUPABASE_PROJECT_REF`, `EXPECTED_PROJECT_REF`                                       |
| embutido | `GITHUB_TOKEN` (criado pelo próprio GitHub)                                          |

Em qual Environment cada um está cadastrado hoje: **NÃO VERIFICADO**.

### 3.4 Vercel (variáveis de build do front)

`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`, `VITE_APP_URL`,
`VITE_TURNSTILE_SITE_KEY`, `VITE_VAPID_PUBLIC_KEY`, `VITE_GOOGLE_LOGIN_ENABLED`. Tudo que começa com `VITE_`
vai para o pacote público do site: nunca é lugar de segredo.

## 4. Rotinas agendadas (pg_cron, horários em UTC)

Retrato de 2026-12-27. Quais estão ativas e o resultado das últimas execuções mudam: leia
`docs/contexto/supabase/cron.md` e `cron-runs.md` (branch `contexto`) antes de remontar e repita o mesmo estado.

| Frequência       | Rotinas                                                                                                                                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a cada 30 s      | `web-scrape-worker-30s`                                                                                                                                                                                                                                          |
| a cada minuto    | `conciliar-tentativas-login`, `instagram-worker-1min`, `process-scrape-queue`, `reap-stuck-queue-tasks`, `sync-gmaps-jobs`, `webhook-dispatcher-1min`, `workflow-engine-1min`                                                                                    |
| 2 e 5 min        | `cnpj-enrich-worker-every-2min`, `capture-db-health`, `email-poll-replies-5min`, `org-violation-alerts-5min`, `circuit-breaker-alerts-every-5min`, `reap-stuck-campaign-messages`, `notificar-tarefas-5min`, `message-dispatch-5min`, `audit-stream-runner-5min` |
| 10 min           | `campaign-dispatch-10min`, `cron-http-archive-10min`, `round18-capture-dlq-snapshots-10m`                                                                                                                                                                        |
| 15 min           | `dlq-alerts-15min`, `capture-api-latency-15min`, `evaluate-api-latency-15min`, `public-api-smoke-15min`, `public-api-warmup-15min`                                                                                                                               |
| 30 min           | `pg-net-watchdog-30m`, `reaper-alerts-30min`, `calendar-sync-30min`, `workflow-engine-scheduled-30min`                                                                                                                                                           |
| de hora em hora  | `crons-parados-horario`, `send-scheduled-reports-hourly`, `sla-alerts-hourly`, `round19-web-scrape-regression-1h`                                                                                                                                                |
| a cada 6 h       | `sync-espelho-6h`, `crm-sync-6h`                                                                                                                                                                                                                                 |
| diária           | `refresh-scores-daily`, `news-signals-collect-daily`, `vault-cookie-health-daily`, `sla-auto-tune-daily`, `sla-snapshot-daily`, `retry-policy-tuner-daily`, `account-deletion-due-daily`, `reenfileirar-enriquecimento-diario`                                   |
| diária (limpeza) | `daily-campaign-logs-retention`, `daily-log-retention`, `daily-health-checks-retention`, `daily-rate-limit-retention`, `purge-dead-letter-daily`, `purge-soft-deleted-daily`, `job-exports-retencao-diaria`                                                      |
| diária (limpeza) | `prune-cron-job-run-details-daily`, `prune-qa-reaper-runs-daily`, `prune-dlq-health-snapshots-daily`, `prune-api-latency-snapshots-daily`, `prune-db-health-snapshots-daily`, `prune-circuit-breaker-snapshots-daily`                                            |
| diária (schema)  | `evaluate-partition-policies-daily`                                                                                                                                                                                                                              |
| semanal/mensal   | `pg-net-snapshots-prune-weekly`, `prune-scheduled-report-runs-monthly`                                                                                                                                                                                           |

As rotinas do GitHub (agendadas) estão nos arquivos de `.github/workflows/`.

## 5. Ordem de remontagem (não ensaiada)

1. **Supabase:** criar o projeto vazio. Se for **restauração de backup**, desligue as rotinas e troque o
   `SUPABASE_URL` do Vault **antes** de qualquer outra coisa: a cópia traz o endereço da produção, e as
   rotinas passariam a chamar a produção.
2. **Vault, antes das migrations** (no SQL Editor, com `vault.create_secret`): cadastrar `SUPABASE_URL` (o
   endereço do projeto **novo**), `SUPABASE_SERVICE_ROLE_KEY` e `PUBLIC_API_SMOKE_KEY`. A ordem importa:
   - a migration `20261227134012` só grava `SUPABASE_URL` se a chave de serviço já estiver no Vault quando ela
     roda. Sem o `SUPABASE_URL`, `public.chamar_edge` devolve `null`: nenhuma rotina chama as functions, não há
     erro e o histórico do cron ainda mostra sucesso;
   - cadastre o `SUPABASE_URL` à mão em vez de deixar a migration deduzir: quando não tira o identificador do
     projeto de dentro da chave, ela copia o endereço das rotinas antigas, que é o da produção;
   - sem `PUBLIC_API_SMOKE_KEY` na hora das migrations, `public-api-smoke-15min` não é agendado e o
     aquecimento fica sem chave (`20261124190000` e `20261125130000`). A chave de verdade só nasce depois,
     criada no app: grave um valor provisório agora (a API responde 401 até a troca), troque o valor do segredo
     depois (as rotinas leem o Vault a cada execução) e marque a chave como `interna` em `api_keys`, pelo
     servidor, para o teste não contar como consumo.
3. **Migrations:** aplicar as do repositório (`supabase db push`). Conferir as extensões contra
   `docs/contexto/supabase/extensions.md`.
4. **Segredos das functions** (seção 3.1) e **deploy** das functions por `edge-functions-deploy.yml`, que
   respeita o `verify_jwt` de `supabase/config.toml`.
5. **Auth (painel):** endereço do site e redirecionamentos, login com Google se usado, proteção contra robôs
   (chave secreta do Turnstile, par da `VITE_TURNSTILE_SITE_KEY`) e regras de cadastro. Nada disso está no
   repositório nem no retrato.
6. **Storage:** buckets `avatars` (público) e `job-exports` (privado) são criados por migration; o conteúdo dos
   arquivos não vem com as migrations.
7. **Vercel:** ligar o repositório, cadastrar as variáveis da seção 3.4 e publicar.
8. **GitHub:** recriar secrets, variáveis, Environments e o ruleset da `main`.
9. **Fornecedores:** atualizar endereços de retorno (OAuth), webhooks e listas de IP que apontem para o projeto
   antigo.
10. **Conferir:**
    - `GET /functions/v1/health` com a **chave de serviço** no `Authorization: Bearer` (o valor de
      `CRON_SERVICE_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` das functions). Só assim a resposta traz `checks`
      (banco, raspagem, Places, IA e rastreio de e-mail); sem ela a função responde `{"status":"ok"}` sem
      consultar nada. O diagnóstico completo faz uma consulta paga à Places API e grava em `health_checks`.
    - Login e uma raspagem pequena.
    - O `health` não olha o Vault: depois de alguns minutos, confira as respostas HTTP das rotinas
      (`net._http_response`) além de `cron-runs.md`, que mostra sucesso mesmo quando nada foi chamado.

Para perda de dados e filas, ver [`disaster-recovery.md`](disaster-recovery.md).

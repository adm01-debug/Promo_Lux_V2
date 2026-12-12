# Inventário de validação de payload das edge functions (SC20)

> Medido em `main` (`90c93cbd4`) em 2026-12-12. Números conferidos por script contra
> `supabase/functions/*/index.ts` e `supabase/config.toml` — não são estimativas do plano.

## 1. O que o item pedia

`docs/auditoria-planejado/06-backend-banco.md` registrava **SC20 = PARCIAL**: "Zod em 16/63
`index.ts`; inventariar as 47 sem Zod". O número do plano estava defasado: hoje o repositório
tem **72 edge functions** e **21 com Zod**.

## 2. Método

Para cada `supabase/functions/<edge>/index.ts`:

1. presença de import de Zod (`zod@`, tanto `esm.sh/zod@3.23.8` quanto `npm:zod`);
2. presença de leitura de corpo de requisição (`await req.json()`), com a linha exata;
3. `verify_jwt` efetivo, lido de `[functions.<edge>]` em `supabase/config.toml`
   (`default` = sem seção própria, herda `verify_jwt = true` do gateway).

Classificação resultante:

| Mecanismo | Edges |
|---|---|
| Zod (schema declarativo) | 21 |
| Guard manual (UUID/enum/tipo/clamp/whitelist) | 24 |
| Não lê corpo de requisição | 27 |
| **Total** | **72** |

**Nenhuma** das 72 edges lê corpo de requisição sem nenhuma validação. O item SC20 não é um
buraco de segurança; é uma inconsistência de *forma* (24 edges validam à mão em vez de schema).

## 3. Tabela completa
| Edge | `verify_jwt` | Linhas | Corpo lido em | Mecanismo de validação |
|---|---|---|---|---|
| `admin-list-companies` | false | 145 | — | não lê corpo |
| `ai-agent` | true | 282 | 155 | Zod |
| `auth-rate-limit` | true | 136 | 40 | guard manual |
| `bitrix-pull` | false | 253 | 72 | Zod |
| `campaign-dispatch` | false | 1060 | 173 | guard manual |
| `campaign-enqueue-recipients` | false | 173 | 51 | guard manual |
| `circuit-breaker-alerts` | false | 115 | — | não lê corpo |
| `cnpj-enrich` | true | 243 | 150 | Zod |
| `cnpj-enrich-worker` | true | 222 | — | não lê corpo |
| `cnpj-settings-status` | true | 74 | — | não lê corpo |
| `conversation-intel` | true | 158 | 64 | guard manual |
| `deliverability-check` | true | 295 | 275 | Zod |
| `dlq-alerts` | false | 166 | — | não lê corpo |
| `email-oauth-callback` | false | 173 | 22 | guard manual |
| `email-oauth-connect` | true | 183 | 36 | guard manual |
| `email-oauth-disconnect` | true | 128 | 23 | guard manual |
| `email-poll-replies` | false | 385 | 64 | guard manual |
| `email-unsubscribe` | false | 178 | — | não lê corpo |
| `email-verify` | true | 592 | 546 | Zod |
| `email-writer-bulk` | default | 340 | 178 | Zod |
| `error-report` | true | 129 | — | não lê corpo |
| `export-scrape-job` | default | 222 | 61 | guard manual |
| `gmaps-places-search` | true | 160 | 93 | Zod |
| `gmaps-proxy` | false | 1158 | 672 | Zod |
| `health` | true | 160 | — | não lê corpo |
| `hubspot-sync` | false | 377 | 236 | guard manual |
| `instagram-connection-status` | true | 156 | — | não lê corpo |
| `instagram-dlq-replay` | true | 111 | 49 | Zod |
| `instagram-enqueue` | true | 188 | 79 | Zod |
| `instagram-worker` | true | 204 | — | não lê corpo |
| `instagram-worker-health` | true | 88 | — | não lê corpo |
| `lead-score-ai` | true | 181 | 78 | guard manual |
| `lusha-cookie-health` | true | 193 | — | não lê corpo |
| `lusha-decision-makers` | true | 827 | 285 | guard manual |
| `lusha-reveal` | true | 463 | 226 | Zod |
| `lusha-search` | true | 611 | 268 | Zod |
| `mcp` | false | 241 | — | Zod |
| `mcp-query` | true | 365 | 225 | guard manual |
| `oracle-cookies-preflight` | true | 226 | — | não lê corpo |
| `oracle-enrich-contact` | true | 349 | 229 | Zod |
| `oracle-push-bitrix` | true | 401 | 113 | Zod |
| `oracle-search-decisors` | true | 734 | 118 | Zod |
| `org-violation-alerts` | true | 272 | — | não lê corpo |
| `pg-net-watchdog` | false | 95 | — | não lê corpo |
| `pipedrive-sync` | false | 135 | 49 | guard manual |
| `prune-job-exports` | false | 296 | 57 | guard manual |
| `public-api` | false | 767 | 679 | guard manual |
| `purge-soft-deleted` | false | 59 | — | não lê corpo |
| `qa-ingest-run` | false | 247 | 151 | guard manual |
| `reaper-alerts` | false | 205 | — | não lê corpo |
| `retry-policy-tuner` | false | 158 | — | não lê corpo |
| `rls-tests` | true | 481 | — | não lê corpo |
| `salesforce-sync` | false | 157 | 54 | guard manual |
| `scim` | false | 281 | 176 | guard manual |
| `scrape-queue-worker` | false | 544 | — | não lê corpo |
| `send-scheduled-reports` | false | 540 | 474 | guard manual |
| `sla-alerts` | false | 145 | — | não lê corpo |
| `sla-auto-tune` | false | 157 | 43 | guard manual |
| `sync-espelho` | false | 488 | 441 | guard manual |
| `system-recovery-status` | true | 62 | — | não lê corpo |
| `technographics-detect` | true | 243 | 99 | guard manual |
| `track-click` | false | 99 | — | não lê corpo |
| `track-open` | false | 74 | — | não lê corpo |
| `vault-cookie-health` | false | 209 | — | não lê corpo |
| `web-dlq-replay` | true | 110 | 49 | Zod |
| `webhook-dispatcher` | true | 302 | 74 | guard manual |
| `web-scrape-discover` | false | 269 | 79 | Zod |
| `web-scrape-enqueue` | true | 168 | 77 | Zod |
| `web-scrape-extract` | true | 136 | 60 | Zod |
| `web-scrape-status` | true | 60 | — | não lê corpo |
| `web-scrape-worker` | false | 424 | — | não lê corpo |
| `workflow-engine` | true | 809 | 304 | Zod |

## 4. Os guards manuais que importam (verificados linha a linha)

Estes são os 8 edges sem Zod onde o corpo chega até escrita privilegiada (`service_role`
ignora RLS). Todos têm gate explícito; a coluna "conferido" aponta o trecho lido.

| Edge | Guard no corpo | Autorização | Conferido |
|---|---|---|---|
| `campaign-dispatch` | `campaign_id` só aceito se casar `/^[0-9a-f-]{36}$/i` | JWT + `has_org_role(..., 'sdr')` na organização da campanha; sem `campaign_id` devolve 403 para usuário (só o cron dispara em lote) | `campaign-dispatch/index.ts:173-175`, `:191-201` |
| `campaign-enqueue-recipients` | `campaign_id` via `UUID.test`, corpo inválido cai em `400 campaign_id_required` | JWT + `has_org_role('sdr')` na org da campanha | `campaign-enqueue-recipients/index.ts:51-53`, `:71-77` |
| `public-api` | `validatePayload(table, body)` — validador próprio por tabela, devolve `400` com lista de erros | API key validada por `authenticate_api_key` + rate limit por chave (`check_api_key_rate_limit`) | `public-api/index.ts:679-686`, `:162-208` |
| `scim` | validadores puros `validarCriacaoUsuarioScim`/`validarAtualizacaoUsuarioScim`/`validarOperacoesPatch` em `_shared/scim-core.ts`; payload inválido → `400 scimType: invalidValue` com o campo culpado | `Authorization: Bearer <scim_token>` validado por RPC `verify_scim_token` + header `X-Org-Id` | `scim/index.ts:184-188`, `:236-247`, `_shared/scim-core.ts:53-162` |
| `sync-espelho` | `origem` só `singu`/`dp`/`todas`; qualquer outro valor cai em `ErroDaOrigem` | `autorizar(req)` | `sync-espelho/index.ts:441-449` |
| `send-scheduled-reports` | `report_id` só `typeof string` | JWT + dono do agendamento (`user_id === authedUserId`); sem `report_id` devolve 400 para usuário | `send-scheduled-reports/index.ts:474-476`, `:491-500` |
| `qa-ingest-run` (revoke) | `id` só `typeof string` | `user_roles.role = 'admin'` global (a tabela `user_roles` e `qa_ingest_tokens` não têm `organization_id`) | `qa-ingest-run/index.ts:151-156`, `:118-124` |
| `technographics-detect` / `lead-score-ai` / `conversation-intel` | campo obrigatório presente + tamanho mínimo (`text` ≥ 10) | `organization_members` do usuário, escopo por `organization_id` | `technographics-detect/index.ts:99-103`, `lead-score-ai/index.ts:78-81`, `conversation-intel/index.ts:64-68` |

Os 5 edges que **não leem corpo** (`cnpj-enrich-worker`, `lusha-cookie-health`,
`oracle-cookies-preflight`, `scrape-queue-worker`, `vault-cookie-health`) foram conferidos
individualmente: são cron/health, chamados por `pg_cron`/`pg_net`, sem payload de entrada.

## 5. Lacunas reais encontradas

1. ~~**`scim` não valida schema.**~~ **Resolvido** (PR #548). Um IdP envia `POST /Users` com
   estrutura SCIM 2.0 (RFC 7643) e o edge fazia `as` em cada campo, gravando o que aparecesse —
   inclusive `active: "false"` (texto) virava `true`, criando membro ativo contra a vontade do IdP.
   Agora `validarCriacaoUsuarioScim`/`validarAtualizacaoUsuarioScim`/`validarOperacoesPatch` em
   `_shared/scim-core.ts` respondem `400` com `scimType: invalidValue` e o campo culpado, antes de
   tocar em `auth.admin.createUser` ou no banco. 21 testes `deno test` passando.
2. **Duas versões de Zod convivem.** `mcp` usa `npm:zod@^4.6.7`; as outras 20 usam
   `esm.sh/zod@3.23.8`. Um helper compartilhado precisa fixar uma versão só.
3. **`public-api` tem validador próprio** (`validatePayload`), não Zod. Funciona e é testado;
   migrar seria churn sem ganho.
4. **Nenhum helper comum de resposta 400.** Cada edge inventa o formato do erro
   (`{ error }`, `{ ok:false, error }`, `scimError`, `{ error, trace_id }`).

## 6. Ações recomendadas (não aplicadas nesta PR)

1. ~~**SCIM com Zod**~~ — **Resolvido sem Zod** (PR #548). Validadores puros em
   `_shared/scim-core.ts` (testáveis por `deno test`, sem arrastar o problema das duas versões de
   Zod); a resposta de erro já usa `schemas: ["urn:ietf:params:scim:api:messages:2.0:Error"]` e
   `scimType: "invalidValue"`.
2. **Helper `_shared/validate.ts`** com `parseJson(req, schema)` → `{ ok, data } | { ok:false, response }`,
   para que edges **novas** nasçam com contrato único; retrofit só onde houver bug.
3. **Padronizar a versão do Zod** em `_shared/schemas.ts` (`npm:zod` fixo) e alinhar `mcp`.
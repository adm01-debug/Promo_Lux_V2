# Onda 0 — Preparação (executada)

> Registro de execução da Onda 0 (E001 a E005). Todas são verificação R0, sem mudança de sistema.
> Executado em 25/12/2026 contra produção (`pttzwlbidamibjssqiqb`), `origin/main` = `2c026eb0b`.

## E001 — Reconferir o HEAD da main

**`git log --oneline 08d9a419..origin/main`:**

```
2c026eb0b docs(plano): adiciona o plano de execução em 200 etapas (#754)
```

**Arquivos mudados:** 25, todos dentro de `docs/plano-execucao-2026-12-25/`. **Nenhum arquivo de código, migration ou workflow.**

**Conclusão:** nenhum item da matriz foi resolvido por terceiros desde o retrato da auditoria.
Nenhum item marcado como `resolvido por terceiros`. Todas as 200 etapas seguem válidas.

## E002 — Acessos

| Sistema                         | Resultado     | Evidência                                                                     |
| ------------------------------- | ------------- | ----------------------------------------------------------------------------- |
| Banco (Supabase Management API) | **acesso**    | `select 1` → `{"ok":1}`                                                       |
| GitHub (conector / `gh`)        | **acesso**    | `gh pr list` respondeu; 0 PRs abertas                                         |
| Vercel (CLI + API)              | **acesso**    | `vercel project ls` e `GET /v9/projects` respondem; time `promo-brindes-2027` |
| Painel Supabase Auth            | **acesso**    | `GET /v1/projects/{ref}/config/auth`                                          |
| Painel Supabase Backups         | **só o dono** | sem endpoint na API de management usada                                       |
| Lovable                         | **só o dono** | não há credencial no ambiente                                                 |

**Secret `SUPABASE_DB_URL`:** já existe (`gh secret list`, criado 2026-12-06). O item que eu
vinha tratando como pendente **está resolvido** — a falha do check `Database Guards` em PR de
dependabot tem outra causa.

## E003 — Configuração de login, tempo real e MCP

Lido em 25/12/2026 via `config/auth` e `pg_policies`/`pg_publication`.

| Item                              | Valor lido                                                                                      | Veredito                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| A-010 `disable_signup`            | `false`                                                                                         | **cadastro ABERTO** — confirmado                          |
| A-026 `password_hibp_enabled`     | `false`                                                                                         | **senha vazada NÃO é bloqueada** — confirmado             |
| A-026 `password_min_length`       | `6`                                                                                             | abaixo do recomendado                                     |
| A-026 `security_captcha_enabled`  | `false`                                                                                         | antirrobô desligado                                       |
| B06-AU4 `mailer_otp_exp`          | `3600` (60 min)                                                                                 | lido                                                      |
| B06-AU4 `mailer_autoconfirm`      | `false`                                                                                         | confirmação de e-mail exigida                             |
| F01-F33 `external_google_enabled` | `false`                                                                                         | **login com Google NÃO existe** — confirmado              |
| A-081 `oauth_server_enabled`      | `false`                                                                                         | **a tela `OAuthConsent.tsx` é código morto** — confirmado |
| A-226                             | `pg_policies` no schema `realtime` = **0**, com **6 tabelas** publicadas em `supabase_realtime` | **confirmado inseguro**                                   |

Usuários: 5 · organizações: 1 · membros: 2.

## E004 — Números que decidem as etapas condicionais

| Item            | Medição                                                                                                                                                                                                                 | Efeito                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| A-024           | 114 tabelas têm `organization_id`; **todas as tabelas de negócio com 0 nulos** (`companies` 90/0, `deals` 6/0, `stakeholders` 8/0, `campaigns` 3/0, `notifications` 7763/0, `scrape_jobs` 127/0, `lusha_contacts` 12/0) | E021 pode ser limitada: o problema é **só** histórico                |
| A-024 (exceção) | **`audit_logs`: 33.393 de 63.604 sem `organization_id` (52,5%)**                                                                                                                                                        | único volume real a corrigir                                         |
| A-038           | `deals.currency` = **`BRL` em 100%** (6 de 6)                                                                                                                                                                           | **nada fora da lista** — etapa de moeda pode fechar como já conforme |
| A-039           | `companies.source` = 2 valores (`gmaps` 85, `manual` 5); `deals.stage_id` = 2 distintos, 0 sem etapa                                                                                                                    | volume baixo, sem texto livre absurdo                                |
| A-113           | 90 empresas, **0 enriquecidas sem dado**                                                                                                                                                                                | **nada a desmarcar** — etapa pode fechar                             |
| I05-O1          | `vault_cookie_snapshots` última foto em **2026-07-30**; todas com `EXTERNAL_VAULT_ANON_KEY ausente`                                                                                                                     | **a saúde de Lusha/LeadContact/LinkedIn não é medida desde julho**   |
| A-144           | **59 jobs, 59 ativos, 0 falhas em 7 dias**                                                                                                                                                                              | rotinas saudáveis; o problema é de **aviso**, não de execução        |

## E005 — Segredos, chave de push e site antigo

**Site antigo da Lovable (DPEN-S5-3):**

| Endereço                   | HTTP                  |
| -------------------------- | --------------------- |
| `promolux.lovable.app`     | **200 — ainda no ar** |
| `lux-ia.lovable.app`       | **200 — ainda no ar** |
| `promo-lux-v2.lovable.app` | 404                   |
| `promo-lux.lovable.app`    | 404                   |

**Chave de push:** `VITE_VAPID_PUBLIC_KEY` existe na Vercel (produção). Não falta.

**Segredos — nenhum valor copiado.** A Vercel tem 37 variáveis `VITE_*`, entre elas nomes que
nunca deveriam ser públicos: `VITE_RESEND_API_KEY`, `VITE_TWILIO_AUTH_TOKEN`,
`VITE_BITRIX_WEBHOOK_URL`, `VITE_LANGFUSE_SECRET_KEY`, `VITE_ADMIN_LIST_TOKEN`.

**Mas não vazam.** Verificado nos 18 arquivos JavaScript publicados em
`https://promolux.gift.app.br`: `0` ocorrências de padrão de chave Resend (`re_`), Twilio
(`AC` + 32 hex), `bitrix24`, `langfuse`, SendGrid ou `sk-`. Nenhuma das 5 variáveis é
referenciada em `src/` (0 referências cada). A Vercel só injeta o que o build referencia.
**O risco é latente, não ativo** — a variável vira vazamento no dia em que alguém a usar.

## Resultado da Onda 0

- [x] E001 — HEAD reconferido, 0 itens resolvidos por terceiros
- [x] E002 — acessos mapeados; `SUPABASE_DB_URL` **já existia**
- [x] E003 — 6 valores lidos; A-010, A-026, F01-F33, A-081 e A-226 **confirmados**
- [x] E004 — 6 medições; 3 itens (A-038, A-039, A-113) podem **fechar sem trabalho**
- [x] E005 — segredos sem vazamento ativo; **site antigo confirmado no ar**

**Itens que a Onda 0 fecha sem precisar de etapa:**

- **A-038** — 100% dos negócios em BRL, nenhuma moeda fora da lista.
- **A-113** — nenhuma empresa marcada como enriquecida sem dado.
- **A-039** — apenas 2 valores de origem, nenhum texto livre aberrante.
- **`SUPABASE_DB_URL`** — já configurado, deixa de ser bloqueio.

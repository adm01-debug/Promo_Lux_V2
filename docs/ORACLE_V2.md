# Oracle v2 — Runbook

## Visão geral

Oracle v2 substitui o workflow do n8n que buscava decisores na Lusha, enriquecia
contatos com LeadContact e cadastrava tudo no Bitrix24. **Não consome crédito
Lusha pago** — usa apenas endpoints de dashboard autenticados por cookie.

Componentes:

| Camada  | Nome                                   | Responsabilidade                                                |
| ------- | -------------------------------------- | --------------------------------------------------------------- |
| Vault   | `supabase.atomicabr.com.br` self-hosted | Guarda cookies `lusha`, `leadcontact`, `linkedin` renovados     |
| Edge    | `oracle-cookies-preflight`             | Valida saúde dos 3 cookies                                      |
| Edge    | `oracle-search-decisors`               | Busca empresa + decisores (Lusha dashboard, grátis)             |
| Edge    | `oracle-enrich-contact`                | Enriquece email/telefone (LeadContact)                          |
| Edge    | `oracle-push-crm`                      | Anti-duplicata + cadastro de contato (stakeholder) e card (deal) no funil proprio |
| Edge    | `oracle-pull-crm`                      | Traz de volta nome, cargo e estagio mexidos no card             |
| Edge    | ~~`oracle-push-bitrix`~~ / ~~`bitrix-pull`~~ | **Removidas** (Onda 2 da substituicao). Ver `docs/audits/PLANO_REMOCAO_BITRIX24.md` |
| Front   | `OracleV2Panel`                        | UI dedicada, atrás da feature flag `oracle_v2`                  |

## Fluxo end-to-end

```
Usuário digita empresa+deps
     │
     ▼
oracle-search-decisors
     │  1. preflight cookie 'lusha'
     │  2. dept map PT→EN
     │  3. dashboard-services.lusha.com/v2/filters/companyName
     │  4. loop /v2/search-agent por departamento
     │  5. dedup por (org, linkedin_public_id)
     │  6. insert lusha_contacts status=pending_enrichment
     ▼
Usuário clica "Revelar" ou "Enriquecer todos"
     │
     ▼
oracle-enrich-contact
     │  1. preflight cookie 'leadcontact'
     │  2. UPDATE lock atômico (status='enriching')
     │  3. Promise.allSettled(findEmailAll, findPhone) por contato
     │  4. pick best email/phone + normaliza BR
     │  5. UPSERT parcial (só se antes era null)
     │  6. status → enriched | not_found | error_*
     ▼
Usuário clica "Enviar N ao funil"
     │
     ▼
oracle-push-crm
     │  1. lock atômico (status='pushing_crm'), só 'enriched' sem crm_contact_id
     │  2. guarda: sem email e sem telefone → error_crm, não polui o funil
     │  3. duplicata por email → telefone → linkedin em stakeholders (mesma organização)
     │  4. empresa por domínio do email (ignora provedor gratuito) → companies
     │  5. cria stakeholder + deal na primeira etapa aberta + deal_activities
     │  6a. duplicado → crm_duplicate   6b. novo → sent_to_crm
     │  7. grava crm_contact_id / crm_card_id / card_stage em lusha_contacts
     │
     ▼
oracle-pull-crm
     │  1. lê deal + stakeholder por crm_contact_id / crm_card_id
     │  2. traz de volta nome, cargo e estágio do card
     │  3. nunca sobrescreve email/telefone (vieram da Lusha, são pagos)
     │  4. card apagado → missing, sem tocar no banco
```

## Feature flag

`feature_flags.flag_key = 'oracle_v2'` — desligue para esconder a aba sem deploy.

## Circuit breakers

| Serviço             | Threshold | Reset  |
| ------------------- | --------- | ------ |
| `cookie_vault`      | 3         | 30s    |
| `lusha_company`     | 5         | 60s    |
| `lusha_search`      | 5         | 60s    |
| `leadcontact_email` | 5         | 120s   |
| `leadcontact_phone` | 5         | 120s   |
| `crm_local`         | 5         | 60s    |

Reset manual: `SELECT reset_circuit_breaker('nome_do_servico');` (admin only).

## Cookies — o que fazer quando quebrar

Todos os cookies são renovados pela automação externa do Claude que popula a
tabela `cookies_config`. O LUX **apenas lê**. Se `oracle-cookies-preflight`
retornar `503`, o problema é do vault, não do LUX:

1. Verifique o dashboard do self-hosted (`supabase.atomicabr.com.br`).
2. Confirme que a automação de renovação está rodando.
3. Após correção, o próximo preflight (5min de refetch) reabre o painel.

Retry: cada leitura do vault faz **3 tentativas com backoff 1s→3s→9s** antes
de falhar. Se todas falharem, o circuit breaker `cookie_vault` abre por 30s.

## Idempotência

- **Sessões**: hash SHA-256(user + org + empresa + deps ordenados). Rechamar
  com mesmos parâmetros retorna a sessão anterior sem reprocessar.
- **Contatos**: unique total `(organization_id, linkedin_public_id)` — mesma
  pessoa nunca duplica dentro da organização. O índice deixou de ser parcial
  porque `ON CONFLICT` do Postgres não infere índices parciais (erro 42P10);
  agora é um UNIQUE total sobre as duas colunas.

## Configuração

- **Nenhum segredo externo**: o destino é o próprio banco, então não existe mais
  webhook de CRM. Os secrets `BITRIX_WEBHOOK_BASE` / `BITRIX_*` são históricos e
  devem ser removidos do Vault (nenhuma edge os lê).
- Estágio de destino: a **primeira etapa aberta** do funil da organização do
  usuário. O núcleo do funil (dedup, empresa por domínio, card + atividade) vive
  em `_shared/crm-funil.ts` (testes em `_shared/__tests__/crm-funil.test.ts`).
- Colunas de retorno em `lusha_contacts`: `crm_contact_id`, `crm_card_id`,
  `card_stage` (migration `20261221210000_crm_proprio_no_lugar_do_bitrix.sql`).
  As colunas `bitrix_contact_id` / `bitrix_card_id` ficam apenas como histórico
  dos registros enviados antes da troca — a produção tinha **zero** linhas
  preenchidas quando o Bitrix foi desligado (medido em 2026-12-21), então não
  houve migração de dados.
- A coluna `lusha_contacts.linkedin_public_id` é `GENERATED ALWAYS` no banco
  e espelha a lógica de `_shared/linkedin-url.ts` (suporta subdomínios de país
  como `br.linkedin.com`). **Alterar a regra no TS exige alterar a expressão
  GENERATED no banco no mesmo commit**, caso contrário edge e DB divergem.

## Observabilidade

- `automation_execution_logs` recebe eventos com `source` `oracle-*` e
  `correlation_id` por requisição.
- `circuit_breakers` visível em Monitoring.
- Logs estruturados JSON no stdout das edges (ADR-006).

## Rollback

Desligar a flag `oracle_v2`:
```sql
UPDATE feature_flags SET is_enabled = false WHERE flag_key = 'oracle_v2';
```
As edges antigas `lusha-decision-makers` / `lusha-reveal` seguem funcionando.

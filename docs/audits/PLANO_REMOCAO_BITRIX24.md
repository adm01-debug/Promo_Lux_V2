# Plano de remoção do Bitrix24 (substituição pelo funil próprio)

Data: 2026-12-21 · Repo: `adm01-debug/Promo_Lux_V2`

Regra do dono: **nenhuma integração com o Bitrix24 é desligada antes de o substituto estar implementado, testado e funcionando, e antes de os dados necessários terem sido migrados e conferidos.** Nenhuma funcionalidade nova depende do Bitrix24.

## 1. Mapa exaustivo do que ainda depende do Bitrix24

> **Histórico (retrato de 2026-12-21).** As edges `oracle-push-bitrix` e `bitrix-pull` saíram do repositório
> depois desta tabela (ver `supabase/functions/retired.txt`); ela não descreve o sistema de hoje.

### 1.1 Edge functions

| Edge | Papel | Situação |
|---|---|---|
| `supabase/functions/oracle-push-bitrix/index.ts` | Empurra decisor (SPA 1328/284) para o Bitrix | **Substituída** por `oracle-push-crm` para envios novos. Mantida apenas para registros históricos. |
| `supabase/functions/bitrix-pull/index.ts` + `_shared/bitrix-pull.ts` | Traz do Bitrix mudanças de card/estágio | **Substituída** por `oracle-pull-crm` para registros no funil próprio. Mantida para registros históricos. |
| `supabase/functions/_shared/crm-funil.ts` (novo) | Núcleo do funil próprio: dedup por e-mail/telefone/LinkedIn, empresa por domínio, primeiro estágio aberto, card + atividade | Testada (8 testes Deno). |
| `supabase/functions/oracle-push-crm/index.ts` (novo) | POST `contact_ids[]` → cria `stakeholders` + `deals` + `deal_activities` | Nova, aguarda DDL. |
| `supabase/functions/oracle-pull-crm/index.ts` (novo) | Traz nome/cargo/estágio do funil próprio | Nova, aguarda DDL. |
| Reaper (`20261126260000_reaper_filas_webhook_cnpj_bitrix.sql`) | Recoloca na fila `bitrix_*` | Histórico; não afeta novos envios. |

### 1.2 Banco (tabelas/colunas)

- `lusha_contacts.bitrix_contact_id`, `bitrix_card_id` — mantidos para registros antigos.
- Novas colunas (migration `20261221210000_crm_proprio_no_lugar_do_bitrix.sql`): `crm_contact_id` (→ `stakeholders.id`), `crm_card_id` (→ `deals.id`), `card_stage`.
- Novos status no CHECK de `enrichment_status`: `pushing_crm`, `sent_to_crm`, `crm_duplicate`, `error_crm` (os do Bitrix ficam).
- Policies por organização em `stakeholders`, `deals`, `deal_activities` (migration acima).
- `migrations/20261207200000_estagio_do_card_do_bitrix.sql` — histórico.

### 1.3 Front-end

| Arquivo | Referência | Situação |
|---|---|---|
| `src/components/lux/lusha/OracleV2Panel.tsx` | Botões, textos e STATUS_INFO | **Migrado**: envia para o funil próprio, mostra Bitrix apenas como "card antigo (Bitrix)" para registros já enviados |
| `src/hooks/useOracleV2.ts` | `useOraclePushBitrix`, `useBitrixPull`, `computeBitrixReadiness` | Mantidos (registros históricos); acrescentados `useOraclePushCrm`, `useCrmPull` |
| `src/components/lux/lusha/StatusBadge.tsx` (+ teste) | Labels dos status `*_bitrix` | Mantido: exibição de status históricos. Novos status `*_crm` são tratados no `STATUS_INFO` do painel |
| `src/components/lux/lusha/LushaCreditUsagePanel.tsx` | Fallback `bitrix_card_id` | Cosmético (nome da empresa quando ausente); migrar quando houver `crm_card_id` |
| `src/hooks/oracleV2Helpers.ts` | `computeBitrixReadiness`, `formatPushResumo` | Não mais usado pelo painel; mantido até remoção dos testes que o cobrem |
| `src/components/lux/monitoring/ReaperHistoryPanel.tsx` / `useReaperHistory.ts` | Contador `bitrix_requeued` | Histórico do reaper |
| `src/lib/tracingBrowser.ts` | Comentário | Sem dependência real |
| `scripts/gen-round27-qa-preflight.ts` e `inventario/estado/edges.json` | Inventário/geração de preflight listam `oracle-push-bitrix` | Atualizar junto com a remoção |
| `.github/workflows/production-smoke.yml` (linha 78) | Smoke de produção chama `oracle-push-bitrix` | Trocar por `oracle-push-crm` no mesmo lote da remoção |
| `src/hooks/useLushaCreditUsage.ts` | Lê créditos por contato | Sem chamada ao Bitrix (só rótulo) |
| Edges `lusha-*`, `oracle-enrich-contact`, `oracle-search-decisors`, `web-scrape-discover` | Citam `bitrix_*` só para preencher/limpar colunas do par histórico | Revisar junto com a limpeza de colunas |
| `_shared/fetch-timeout.ts`, `ssrf-guard.ts`, `phone-br.ts`, `lusha-credit-log.ts` | Menção em comentário | Sem dependência |
| `src/integrations/supabase/types.ts` | Tipos gerados | Atualizar após aplicação do DDL |

### 1.4 Documentação

`docs/ORACLE_V2.md`, `docs/estado/02-backend-edge-functions.md`, `docs/estado/04-integracoes.md`, `docs/schema-tabelas-principais.md` (entre outros) mencionam Bitrix24 — atualizar quando a migração de dados for concluída.

## 2. O que o substituto já cobre

- Envio de decisor enriquecido → contato (`stakeholders`) + negócio (`deals`) na primeira etapa aberta do funil do usuário + trilha em `deal_activities`.
- Deduplicação por e-mail, telefone (dígitos) ou LinkedIn antes de criar; empresa casada por domínio do e-mail corporativo (ignora provedores gratuitos).
- Conferência (pull) de nome, cargo e estágio do negócio sem sobrescrever e-mail/telefone.
- Anti-IDOR: só contatos da organização do usuário autenticado (`getUserOrgIds`).
- Trava de concorrência por status (`pushing_crm`) para não duplicar envio simultâneo.
- UI: botão "Enviar N ao funil", confirmação, progresso, resultado e "ver no funil" (`/?view=deals`).

## 3. O que falta (em ordem) ? atualizado em 2026-12-21

1. ~~Aplicar a migration~~ **APLICADA em producao.** `20261221210000_crm_proprio_no_lugar_do_bitrix.sql`
   entrou pela PR #727 (`bbae02908`) e as colunas existem: medido em 2026-12-24,
   `crm_contact_id` e `crm_card_id` presentes em `lusha_contacts`. Funil proprio
   ativo com 8 `stakeholders` e 6 `deals`.
2. ~~Migration de dados hist?ricos~~ **N?o h? dado a migrar.** Medido em produ??o
   em 2026-12-21 via PostgREST (service key):
   | Consulta | Resultado |
   |---|---|
   | `lusha_contacts` total | 12 |
   | `lusha_contacts.bitrix_contact_id` preenchido | **0** |
   | `lusha_contacts.bitrix_card_id` preenchido | **0** |
   | `lusha_contacts.enrichment_status = pushing_bitrix` | **0** |
   | `qa_reaper_runs.bitrix_requeued` (soma) | **0** |
   | `deal_activities` total | 0 |
   | `stakeholders` / `deals` (funil pr?prio) | 8 / 6 |
   | colunas `crm_contact_id` / `crm_card_id` | ainda n?o existem (migration #714) |

   Com zero v?nculos gravados, o passo 2 vira **no-op**: nenhum registro foi
   cadastrado no Bitrix por este app. As colunas `bitrix_*` ficam s? como
   hist?rico vazio e podem ser removidas em migration futura.
3. ~~Remover chamadas ativas ao Bitrix~~ ? **FEITO na PR #715 (Onda 2)**:
   removidas as edges `oracle-push-bitrix` e `bitrix-pull`, os m?dulos
   `_shared/bitrix-client.ts` / `_shared/bitrix-pull.ts` (e testes), os hooks
   `useOraclePushBitrix` / `useBitrixPull` / `oracleV2Helpers.ts` (e testes),
   as se??es correspondentes em `supabase/config.toml`, o smoke de produ??o
   passou a chamar `oracle-push-crm` e o invent?rio de edges foi regenerado.
   A UI do Oracle v2 ja usava `useOraclePushCrm` / `useCrmPull` desde a #714.

   **Codigo removido do repositorio? Sim. Removido de producao? AINDA NAO.**
   Medido em 2026-12-24: `supabase/functions/` nao tem nenhum diretorio `*bitrix*`
   nem `_shared/*bitrix*` (sobraram apenas as colunas historicas no banco), mas as
   duas functions continuam **ACTIVE** no projeto `pttzwlbidamibjssqiqb`.

   Por que ainda estao la: `supabase functions deploy` roda sem `--prune`, entao
   function publicada fora do repositorio fica intacta. A remocao depende do workflow
   `functions-retirement.yml`, que lista `oracle-push-bitrix` e `bitrix-pull` em
   `supabase/functions/retired.txt` e roda no Environment `production` -- ou seja,
   espera aprovacao humana. O run do merge (`51518640576`) esta em `waiting` desde
   2026-12-24 05:33.

   Pre-condicao remedida em 2026-12-24, `lusha_contacts` (12 linhas): `bitrix_card_id`
   preenchido = **0**, `bitrix_contact_id` preenchido = **0**, sincronizados nos ultimos
   30 dias = **0**, `lusha_credit_usage_log` = **0** linhas, `qa_reaper_runs.bitrix_requeued`
   somado = **0**. Nenhum dado vivo depende das duas functions.

4. **Reaper**: n?o precisa mudar. O que ele faz ? devolver `pushing_bitrix` (nome
   do status hist?rico) para `enriched`; sem as edges antigas ele apenas destrava
   um registro preso e **n?o chama o Bitrix**. Como `pushing_bitrix` = 0 linhas,
   na pr?tica ele n?o age sobre nada.
5. **Docs**: `docs/ORACLE_V2.md` atualizado na #715 (fluxo `oracle-push-crm` /
   `oracle-pull-crm`, sem segredo externo). `docs/estado/*` s?o fotos datadas
   da medi??o de 2026-12-05/06 e receberam nota de atualiza??o; n?o reescritos.
   `docs/schema-tabelas-principais.md` reflete o schema real (colunas hist?ricas).
6. ~~Env/segredos~~ **LIMPO, conferido em 2026-12-24.** Nenhum segredo `BITRIX_*`
   existe no projeto `pttzwlbidamibjssqiqb`: a lista de secrets da Management API
   tem 19 entradas e nenhuma e `BITRIX_*`; `vault.secrets` tem apenas
   `PUBLIC_API_SMOKE_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. Busca por `BITRIX_`
   em todo o codigo (`*.ts`, `*.tsx`, `*.toml`, `*.yml`, `*.json`, fora de
   `docs/`) retorna **zero** ocorrencias. Nao ha credencial viva do Bitrix.

## 4. Encerramento (24/12/2026)

**Remocao concluida.** O Environment `production` do run `51518640576`
(`Functions Retirement`) foi aprovado em 24/12/2026 e o run terminou
`completed / success`.

Medido na Management API do projeto `pttzwlbidamibjssqiqb` antes e depois:

| Grandeza | Antes | Depois |
|---|---|---|
| Functions no projeto | 82 | **80** |
| `bitrix-pull` | `ACTIVE` | **removida** |
| `oracle-push-bitrix` | `ACTIVE` | **removida** |
| `oracle-pull-crm` (substituto) | `ACTIVE` | `ACTIVE` |
| `oracle-push-crm` (substituto) | `ACTIVE` | `ACTIVE` |

Pre-condicao que autorizou a remocao, medida em producao na tabela
`lusha_contacts` (nao `contatos`):

- `com_card = 0` e `com_contact_id = 0` — nenhum contato dependia do card do
  Bitrix;
- `sync_30d = 0` — nenhuma sincronizacao nos ultimos 30 dias;
- `total_contatos = 12` (nenhum removido);
- `log_creditos = 0` e `reaper_requeue = 0`.

Ultimas conferencias:

- Busca por chamada de API ao Bitrix (`bitrix24.`, `.bitrix.`, `bx24`,
  `BITRIX_WEBHOOK`) em `src/`, `supabase/` e `scripts/` na `main`: **zero**
  ocorrencias.
- O que restou com a palavra "bitrix" e somente historico: colunas legadas
  (`bitrix_contact_id`, `bitrix_card_id`, `bitrix_stage_id`) e rotulos de UI
  de estados antigos do funil. Nenhuma delas abre chamada externa.

Nao ha pendencias abertas de substituicao do Bitrix neste repositorio.
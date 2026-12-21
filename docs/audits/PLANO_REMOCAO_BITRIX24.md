# Plano de remoção do Bitrix24 (substituição pelo funil próprio)

Data: 2026-12-21 · Repo: `adm01-debug/Promo_Lux_V2`

Regra do dono: **nenhuma integração com o Bitrix24 é desligada antes de o substituto estar implementado, testado e funcionando, e antes de os dados necessários terem sido migrados e conferidos.** Nenhuma funcionalidade nova depende do Bitrix24.

## 1. Mapa exaustivo do que ainda depende do Bitrix24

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

## 3. O que falta (em ordem)

1. **Aplicar a migration** `20261221210000_crm_proprio_no_lugar_do_bitrix.sql` (Regra 8 — depende do dono) e regenerar os tipos TS.
2. **Migration de dados históricos** (quando o dono autorizar): copiar contatos com `bitrix_contact_id/bitrix_card_id` para `stakeholders`/`deals` preservando o vínculo, com relatório de conferência.
3. **Remover chamadas ativas ao Bitrix** somente depois de 1 e 2: `oracle-push-bitrix`, `bitrix-pull`, hooks `useOraclePushBitrix`/`useBitrixPull`/`computeBitrixReadiness`, labels `*_bitrix` quando não houver mais registros.
4. **Reaper**: parar de reinserir fila `bitrix_*` após a remoção das edges.
5. **Docs**: atualizar `docs/estado/*`, `docs/ORACLE_V2.md` e `docs/schema-tabelas-principais.md`.
6. **Env/segredos**: remover `BITRIX_*` do Vault/Secrets após o desligamento.
# Ciclo de vida: lead, negócio e campanha

Documento de referência do **SC14**. Descreve as três máquinas de estado do
produto: como o estado é calculado, quem o valida e quais transições são
proibidas. A fonte de verdade não é este texto — é o **banco**: as funções e
triggers citados aqui estão em produção e são eles que bloqueiam a transição.

Medição: **2026-12-12**, projeto `pttzwlbidamibjssqiqb` (produção), `main` em
`90c93cbd4`.

---

## 1. Visão geral

| Entidade | Onde o estado mora | Quem decide o estado |
|---|---|---|
| **Lead / empresa** (`companies`) | `companies.lifecycle_stage` + `company_lifecycle_history` | **Calculado** por `calcular_ciclo_de_vida_empresa()` — nunca digitado pelo usuário |
| **Negócio** (`deals`) | `deals.stage_id` → `deal_stages` (`type` = `open`/`won`/`lost`) | Usuário move a etapa; `validate_deal_stage_transition()` valida |
| **Campanha** (`campaigns`) | `campaigns.status` (`campaign_status`) | Usuário muda status; `campaigns_status_transicao_valida()` valida |

**Não existe tabela `leads`.** "Lead" no LUX IA é uma **empresa** (`companies`)
pontuada por IPC (`ipc_score`) — o estágio de vida é derivado. Qualquer decisão
de produto que assuma uma tabela de leads separada está errada.

---

## 2. Lead / empresa — estado derivado

`companies.lifecycle_stage` ∈ `lead`, `mql`, `sql`, `oportunidade`, `cliente`,
`churn`. O valor é **recalculado por trigger** sempre que muda algo que
influencia o estágio (`trg_deal_ciclo_de_vida` em `deals`, após
`INSERT/DELETE/UPDATE OF stage_id, company_id, deleted_at`).

### 2.1 Regra de precedência

`calcular_ciclo_de_vida_empresa()` avalia na ordem abaixo e **para no primeiro
que casar**:

| Ordem | Condição | Estágio |
|---|---|---|
| 1 | empresa com `campaign_recipients.unsubscribed_at` **ou** qualquer negócio não deletado em etapa `lost` | `churn` |
| 2 | qualquer negócio não deletado em etapa `won` | `cliente` |
| 3 | qualquer negócio não deletado em etapa `open` (ou sem etapa) | `oportunidade` |
| 4 | `campaign_recipients.replied_at` preenchido | `sql` |
| 5 | `companies.ipc_score >= ipc_qualified_threshold()` | `mql` |
| 6 | caso contrário | `lead` |

Consequências que precisam estar claras para o time comercial:

- **`churn` vence tudo.** Um cliente com negócio ganho que se descadastra da
  campanha vira `churn`, mesmo com contrato ativo.
- **Um lead pode "pular" estágios** sem interação: se a empresa já tem negócio
  aberto, ela nasce `oportunidade` — não passa por `mql`.
- O limiar de IPC é dinâmico (`ipc_qualified_threshold()`), então mudar a
  configuração muda o corte `mql`/`lead` na próxima recalculada.

### 2.2 Histórico

Cada mudança de estágio grava uma linha em `company_lifecycle_history`
(`organization_id`, `company_id`, `from_stage`, `to_stage`) com
`companies.lifecycle_changed_at`. Em produção: 5 linhas registradas — as 5
empresas hoje em `oportunidade`, o que prova que o caminho de recálculo está
vivo.

Distribuição atual: `mql` 70, `oportunidade` 5, `lead` 1.

---

## 3. Negócio — etapas e transições

### 3.1 Estrutura

`deal_stages` é **por organização** (não é enum fixo). Cada etapa tem:

| Campo | Regra |
|---|---|
| `type` | `open`, `won` ou `lost` (`deal_stages_type_check`) |
| `probability` | 0–100 (`deal_stages_probability_check`) — usada no forecast |
| `position` | ordem no funil (`order by position asc`, `useDeals.ts:52`) |

Pipeline padrão semeado (`create_default_deal_stages`): Qualificado (25 %) →
Proposta (50 %) → Negociação (75 %) → Ganho (100 %, `won`) → Perdido (0 %,
`lost`).

### 3.2 Matriz de transição

| De \ Para | `open` | `won` | `lost` |
|---|---|---|---|
| `open` | ✅ | ✅ | ✅ (**exige motivo da perda**) |
| `won` | ❌ `check_violation` | ✅ (no-op) | ❌ `check_violation` |
| `lost` | ❌ `check_violation` | ❌ `check_violation` | ✅ (no-op) |

Mensagens reais: *"negocio fechado (won) nao volta para etapa aberta (open)"* e
*"nao e possivel trocar diretamente entre ganho e perdido (won -> lost)"*.

Ou seja: **negócio fechado é terminal**. Reabrir exige criar outro negócio — não
há caminho de UI nem de SQL que contorne, porque a validação é
`BEFORE UPDATE OF stage_id` no banco.

### 3.3 Guardas ativas em `deals`

| Trigger | Função | Efeito |
|---|---|---|
| `trg_deals_a_valida_transicao_etapa` (BEFORE UPDATE OF `stage_id`) | `validate_deal_stage_transition()` | bloqueia `won`/`lost` → aberto e `won` ↔ `lost` |
| `trg_deals_b_exige_motivo_perda_insert` (BEFORE INSERT) | `require_lost_reason_on_loss()` | entrar em `lost` exige `lost_reason_id` **da mesma organização** |
| `trg_deals_set_closed_at` (BEFORE UPDATE OF `stage_id`) | `set_deal_closed_at()` | preenche `closed_at` em `won`/`lost`, limpa ao voltar para aberto |
| `trg_deals_set_closed_at_insert` (BEFORE INSERT) | `set_deal_closed_at_insert()` | mesma regra na criação |
| `trg_deal_ciclo_de_vida` (AFTER INSERT/DELETE/UPDATE) | `trg_deal_ciclo_de_vida()` | recalcula `companies.lifecycle_stage` (inclusive da empresa antiga quando o negócio troca de empresa) |
| `trg_deal_stage_change` (AFTER UPDATE) | `log_deal_stage_change()` | grava `deal_activities` tipo `stage_change` com "Etapa A → Etapa B" |
| `increment_deals_version` (BEFORE UPDATE) | `increment_version()` | concorrência otimista: `where version = N` (`useDeals.ts:180-182`) |
| `trg_audit_deals`, `trg_wh_deals`, `trg_soft_delete_admin_deals` | auditoria / webhook / soft delete só para admin | rastro e integração |

`require_lost_reason_on_loss()` também exige que o motivo pertença à mesma
organização do negócio — sem isso o relatório de perdas misturaria clientes
diferentes.

---

## 4. Campanha

### 4.1 Estados

`campaign_status` = `draft`, `active`, `paused`, `completed`, `archived`.
Default `draft`.

### 4.2 Matriz de transição (`campaigns_status_transicao_valida`)

| De \ Para | `draft` | `active` | `paused` | `completed` | `archived` |
|---|---|---|---|---|---|
| `draft` | ✅ | ✅ | ❌ | ❌ | ✅ |
| `active` | ❌ | ✅ | ✅ | ✅ | ✅ |
| `paused` | ❌ | ✅ | ✅ | ❌ | ✅ |
| `completed` | ❌ | ❌ | ❌ | ✅ | ✅ |
| `archived` | ❌ | ❌ | ❌ | ❌ | ✅ |

Regras que a tabela resume:

- `archived` é **sempre** destino válido (sair da lista não redispara nada), mas
  é **terminal**: nada sai de `archived`.
- `completed` é **terminal** para disparo: para rodar de novo é preciso
  **duplicar a campanha** — a mensagem de erro traz exatamente isso como HINT.
- Pausar e retomar (`active` ↔ `paused`) é livre.
- Valor de status desconhecido (registro herdado) não é bloqueado, para permitir
  correção manual.

Distribuição atual: `paused` 1, `active` 1, `completed` 1.

### 4.3 Outras guardas de campanha

`send_window_start < send_window_end` (0–24 h), `send_window_days ⊆ {1..7}`,
`ab_min_confidence` entre 0,5 e 1, `ab_winner_metric ∈ {open, click, reply}`,
soft delete só para admin (`trg_soft_delete_admin_campaigns`) e auditoria
(`audit_campaigns`).

---

## 5. Como verificar

```sql
-- estado das etapas do funil (a ordem importa: position)
select name, type, probability, position from deal_stages order by position;

-- guardas instaladas
select tgname, pg_get_triggerdef(oid)
from pg_trigger
where tgrelid in ('public.deals'::regclass, 'public.campaigns'::regclass)
  and not tgisinternal;

-- regra efetiva de cada guarda
select proname, prosrc from pg_proc
where proname in ('validate_deal_stage_transition',
                  'campaigns_status_transicao_valida',
                  'calcular_ciclo_de_vida_empresa');

-- prova de que o recálculo de ciclo de vida rodou
select company_id, from_stage, to_stage, created_at
from company_lifecycle_history order by created_at desc limit 10;
```

---

## 6. Lacunas conhecidas

1. **`deal_stages.position` está 0 em quase todas as etapas** em produção (só
   Qualificado/Proposta/Negociação/Ganho/Perdido têm posição). Com `order by
   position asc`, empates deixam a ordem do funil indefinida — `Lead`, `QA`,
   `Stage A`, `Stage B`, `Prospecção` e `Qualificação` aparecem em ordem
   arbitrária.
2. **Etapas duplicadas por organização**: `Qualificado`, `Proposta`,
   `Negociação`, `Ganho` e `Perdido` existem duas vezes (semeadura executada
   mais de uma vez). O forecast por `probability` soma as duas cópias.
3. **`workflow_status`** (`draft/active/paused/completed/failed/running/archived`)
   **não tem** verificação de transição equivalente à de campanha —
   `NÃO VERIFICADO` se é intencional (workflows podem ser reiniciados).
4. **`churn` sobrepõe contrato ativo** (§2.1): regra de negócio assumida pelo
   código, não documentada antes deste arquivo.
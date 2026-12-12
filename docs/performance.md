# Performance — baseline, orçamento e como medir

Documento de referência do SC12. Registra o **baseline medido** (servidor e
bundle), o **orçamento** que não deve ser estourado e o procedimento para
repetir a medição. Não é plano de otimização: as ações em aberto estão na §6.

Medição de referência: **2026-12-12**, `main` em `90c93cbd4`, projeto Supabase
`pttzwlbidamibjssqiqb` (produção).

---

## 1. Orçamento (o que conta como "rápido o bastante")

| Indicador | Orçamento | Origem |
|---|---|---|
| API `p95` por path | ≤ **800 ms** | `api_latency_alert_settings.p95_critical_ms` da org real (default da tabela é 1500) |
| Taxa de erro da API | ≤ **0,5 %** | folga de 8× sobre o baseline atual (0,059 %) |
| Payload de entrada (HTML + modulepreload + CSS) | ≤ **400 kB gzip** | baseline atual 381 kB — margem apertada de propósito |
| Chunk individual | ≤ **150 kB gzip** | nenhum chunk deve travar a thread principal |
| LCP / INP / CLS | ≤ 2,5 s / ≤ 200 ms / ≤ 0,1 | Web Vitals "bom" — **sem medição de campo hoje** (§6.1) |

`p95` acima de 800 ms por 3 snapshots consecutivos dispara alerta para os
admins (`consecutive = 3`, `cooldown_hours = 6`).

---

## 2. Baseline do servidor

Coleta a cada 15 min (`capture-api-latency-15min`), avaliação 5 min depois
(`evaluate-api-latency-15min` → `evaluate_api_latency_alerts()`).

Janela: **2026-11-24 14:15 UTC → 2026-12-12 01:30 UTC** — 8.391 snapshots.

| Métrica | Valor |
|---|---|
| Requisições | 54.252 |
| Erros | 32 (0,059 %) |
| `p50` médio | 275,2 ms |
| `p95` médio | 482,1 ms |
| `p99` médio | 507,2 ms |
| `p99` máximo | 2.758 ms |

### 2.1 Por path

| Path | Requisições | Erro | p50 | p95 | p99 (pior) |
|---|---|---|---|---|---|
| `/public-api/events` | 20.195 | 0,158 % | 308,5 ms | 569,1 ms | 2.675 ms |
| `/public-api/me` | 13.525 | 0 % | 189,9 ms | 441,3 ms | 2.758 ms |
| `/public-api/companies` | 6.943 | 0 % | 298,4 ms | 473,8 ms | 2.086 ms |
| `/public-api/deals` | 6.819 | 0 % | 292,1 ms | 466,1 ms | 1.895 ms |
| `/public-api/stakeholders` | 6.770 | 0 % | 287,3 ms | 460,0 ms | 1.631 ms |

Os 32 erros da janela são **todos** de `/public-api/events` (é o único path com
erro). Nos últimos 10 dias a taxa de erro é zero.

### 2.2 Tendência diária (p95)

| Dia | Requisições | Erros | p95 |
|---|---|---|---|
| 2026-12-12 | 224 | 0 | 425,2 ms |
| 2026-12-11 | 3.072 | 0 | 400,2 ms |
| 2026-12-10 | 3.072 | 0 | 398,7 ms |
| 2026-12-09 | 3.072 | 0 | 687,0 ms |
| 2026-12-08 | 3.072 | 0 | 879,3 ms |
| 2026-12-07 | 3.072 | 0 | 835,7 ms |
| 2026-12-06 | 3.072 | 0 | 784,9 ms |
| 2026-12-05 | 3.072 | 0 | 753,2 ms |
| 2026-12-04 | 3.072 | 0 | 371,2 ms |
| 2026-12-03 | 3.072 | 0 | 329,3 ms |

**2026-12-05 a 2026-12-09 ficou acima do orçamento** (753–879 ms) e voltou ao
normal em 12-10 — a mesma janela em que os alertas dispararam
(`api_latency_alert_history`: 88 registros, último em 2026-12-10 16:20 UTC).
Ou seja: o caminho captura → avaliação → alerta está **funcionando de ponta a
ponta**, e a detecção precedeu a recuperação natural em um dia.

### 2.3 Como reproduzir

```sql
select min(captured_at), max(captured_at), count(*),
       sum(requests), sum(errors),
       round(100.0*sum(errors)/nullif(sum(requests),0),3) erro_pct,
       round(avg(p50_ms),1) p50, round(avg(p95_ms),1) p95,
       round(avg(p99_ms),1) p99, round(max(p99_ms),1) p99_max
from api_latency_snapshots;

select path, sum(requests) reqs,
       round(100.0*sum(errors)/nullif(sum(requests),0),3) erro_pct,
       round(avg(p50_ms),1) p50, round(avg(p95_ms),1) p95,
       round(max(p99_ms),1) p99_pior
from api_latency_snapshots group by path order by 2 desc;

select date_trunc('day', captured_at)::date dia, sum(requests) reqs,
       sum(errors) errs, round(avg(p95_ms),1) p95
from api_latency_snapshots group by 1 order by 1 desc limit 10;
```

---

## 3. Baseline do bundle (front)

`npm run build` no `main` `90c93cbd4`: **151 chunks**, 24 views em chunk lazy.

| Conjunto | Gzip |
|---|---|
| JS total (todas as chunks) | 1.217.490 B (**1,16 MiB**) |
| CSS total | 31.494 B (**30,8 KiB**) |
| **Entrada** (HTML + `modulepreload` + CSS do `<head>`) | 390.475 B (**381 KiB**) |

Entrada = 16 chunks JS + 2 CSS, medido somando o que o `dist/index.html`
pré-carrega:

| Chunk gz | Chunk |
|---|---|
| 96.382 | `vendor-react` |
| 56.965 | `vendor-motion` |
| 56.037 | `vendor-supabase` |
| 51.098 | `vendor-map` (Leaflet) |
| 37.114 | `vendor-ui` |
| 29.594 | entry (`index`) |
| 24.585 | `index.css` |
| 9.476 | `utils` |
| 9.029 | `dist` |
| 9.027 | `vendor-query` |
| 6.670 | `vendor-map.css` (Leaflet) |
| 1.617 + 1.285 + 479 + 387 + 268 + 247 + 215 | `createLucideIcon`, `useOrganizations`, runtime, `useSyncedState`, `auth-context`, `active-org-context`, `client` |

Maiores chunks carregados **sob demanda** (saudável, todos atrás de clique ou de
import dinâmico):

| Chunk gz | Chunk | Quando carrega |
|---|---|---|
| 140.120 | `exportAnalyticsPDF` | clique em exportar PDF (`AnalyticsView.tsx:33`) |
| 109.910 | `CartesianChart` | gráficos do Analytics/Monitoring |
| 87.890 | `Monitoring` | rota de monitoring |
| 46.480 | `html2canvas` | clique em exportar PDF |
| 42.600 | `Index` | shell do app |
| 32.190 | `LushaIntelligenceView` | rota Lusha |

Nenhuma chunk lazy acima do orçamento de 150 kB.

### 3.1 Como reproduzir

```bash
npm run build
cat dist/index.html            # o que entra no caminho crítico
du -b dist/assets/*.js | sort -n   # tamanho raw por chunk (gzip: | gzip -c | wc -c)
```

---

## 4. O que já existe no sistema

- **Latência e erro por path, com histórico**: `api_latency_snapshots` +
  painel `ScrapeLatencyPanel` (p50/p95/p99).
- **Alerta automático** por org: `api_latency_alert_settings` (UI em
  `ApiLatencyAlertSettingsCard`) → `evaluate_api_latency_alerts()` a cada 15 min.
- **Alerta de 5xx**: `20261124240000_api_alert_error_rate_5xx.sql`.
- **Circuit breaker / DLQ / reaper**: cards em `monitoring/` com alerta próprio.
- **Code splitting** por rota e por view (`viewRegistry.ts`, 24 views lazy) e
  por biblioteca pesada (`manualChunks` em `vite.config.ts`).
- **Carga sob demanda das libs de PDF** (`jspdf` + `html2canvas` só no clique).

---

## 5. O que **não** existe

1. **Nenhuma métrica de campo do navegador.** Sem RUM, LCP/INP/CLS não são
   medidos — não há como afirmar se o app é "bom" em Web Vitals hoje.
   `rg -i "web-vitals|lighthouse"` no repo = 0 ocorrências.
2. **Nenhum teste de performance no CI.** `quality-gate` não mede bundle nem
   Lighthouse, então uma regressão de payload passa sem bloqueio.
3. **Leaflet no caminho crítico.** O chunk `vendor-map` (51,1 kB gz JS +
   6,7 kB gz CSS) está na tabela de pré-carregamento que o `dist/index.html`
   carrega ao abrir **qualquer** página, mas o mapa só é usado na view `map`.
   Evidência: `dist/index.html` lista `vendor-map-*.js`/`.css`, e a medição com
   Playwright do build local mostra a requisição de `vendor-map-ClwO9GFv.js`
   (182 kB raw) no boot, antes de qualquer navegação.
4. **`/public-api/events` concentra 100 % dos erros** da janela (32 de 32) e é o
   path mais chamado (20.195 de 54.252).

---

## 6. Ações em aberto, em ordem de impacto

| # | Ação | Efeito esperado | Risco |
|---|---|---|---|
| 1 | Ligar o Leaflet apenas na view `map` (import aninhado dentro de `CompaniesMapView`), tirando `vendor-map` da tabela de pré-carga do boot | −51,1 kB gz e −182 kB de parse em toda abertura do app | montagem do mapa passaria a ter 1 salto extra de rede na primeira visita à view |
| 2 | Medir Web Vitals de campo (RUM) e alimentar o painel existente | LCP/INP/CLS deixam de ser "NÃO VERIFICADO" | dependência nova (`web-vitals`) + destino de gravação |
| 3 | Rodar Lighthouse no CI contra o build de produção | regressão de payload passa a bloquear PR | workflow novo (regra 8: exige aprovação do dono) |
| 4 | Investigar a janela 2026-12-05→12-09 (p95 753–879 ms) e a taxa de erro de `/public-api/events` | volta a folga no orçamento de p95 | investigação, sem mudança de código |

**NÃO VERIFICADO:** valores de LCP/INP/CLS (não há instrumentação) e latência de
produção do front (a medição local com `vite preview` não tem rede real e o build
local não recebe `VITE_SUPABASE_URL`, então a aplicação não inicializa — só o
grafo de requisições do bundle é válido).
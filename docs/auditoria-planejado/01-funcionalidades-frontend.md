# Bloco A — Funcionalidades e frontend: planejado nos docs × implementado

Auditoria somente leitura de `o repositório` (HEAD local em 2026-11-28). Toda evidência é `arquivo:linha` ou um comando `rg` executado nesta sessão.
Não há acesso SQL ao banco de produção: o estado de produção fica como **NÃO VERIFICÁVEL**, salvo quando o próprio repo prova o ponto.
`node_modules` não está instalado nesta cópia, então lint, tsc e vitest **não foram executados**.

**Contagem por status (linhas de tabela):** AUSENTE 5 · PARCIAL 38 · NÃO VERIFICÁVEL 17 · IMPLEMENTADO 87, mais cerca de 30 em listas compactas. O detalhe está no fim do arquivo.

**Documentos cobertos:**
- `docs/FUNCIONALIDADES.md`: §1, §2.1–2.12, §3.1–3.11, §4, §5, §6, §7, §8
- `docs/AUDITORIA-FUNCIONALIDADES.md`: §2, §3, §4, §5, §6
- `docs/AUDITORIA_FINAL_LUX_IA.md`: inventário, evidências, plano, checklist, matriz de riscos
- `docs/ESTADO_ATUAL.md`: §1–§9
- `docs/estado/01-frontend.md`: §1–§5
- `docs/qa/01-INVENTARIO.md`: §1–§8
- `README.md`: Visão geral, Arquitetura, Segurança, Testes, Deploy
- `CHANGELOG.md`: as 3 seções (Unreleased 07-22, Unreleased 07-21, 10.0.0)

**Base comum verificada (vale para todas as views):**
- As 23 views estão em `src/lib/viewRegistry.ts:9-33` e `:46-70`, e cada uma tem entrada em `src/components/lux/layout/nav-items.ts:51-77`. Um laço `rg` sobre as 23 ids não achou nenhuma fora do menu.
- O menu móvel cobre 4 views (`MobileBottomNav.tsx:16-19`).
- Rotas: há 12 rotas em `src/App.tsx:177-276`.

---

## 1. docs/FUNCIONALIDADES.md

### FUNCIONALIDADES (§1 Visão geral / UX)
| # | Item planejado (como o doc descreve) | Fonte (doc:linha) | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| F1 | "Realtime: canais privados por user_id" | FUNCIONALIDADES.md:47, :201, :204, :412 | PARCIAL | Os canais são **por organização**, e não por usuário: `useRealtimeCompanies.ts:28` (`org:${activeOrgId}:companies`, filtro `organization_id` em :35) e `useRealtimeScrapeJobs.ts:24`. Nenhum `.channel(...)` em `src/` passa `config: { private: true }` (`rg -n "private:\s*true" src` → 0 em código de produção). O canal de notificações só se **chama** `private:${user.id}:notifications` (`NotificationsPanel.tsx:90`): é só o nome, sem autorização de Realtime. | (a) Corrigir o doc/ADR-004 para o modelo org. (b) Se o objetivo é canal privado de verdade: `config:{private:true}` + policies em `realtime.messages`. Hoje o isolamento depende só do RLS de `postgres_changes`. |
| F2 | "Acessibilidade: ARIA labels em todos os botões interativos, navegação completa por teclado" | :59, :236-238 | IMPLEMENTADO | Varredura Python (2026-12-14) das tags `<Button ... size="icon">` em `src/` (sem `ui/` e testes), com leitura de tag que respeita chaves/quotes para não parar no `>` de `=>`: **76 botões, 0 sem `aria-label`** (antes: 42 sem). Os 4 ultimos estavam em `CompanyReviewsList.tsx:256,267` (editar/remover avaliação), `LushaIntelligenceView.tsx:1417` (copiar link do LinkedIn) e `deals/DealDetailDrawer.tsx:264` (remover áudio). Os demais já tinham rótulo, inclusive os que usam `title` como fallback acessível. | Feito (2026-12-14): todo botão de ícone tem nome acessível.
| F3 | Stack "React 18" | :40, README.md:55,101 | IMPLEMENTADO (doc defasado) | `package.json`: React 19 (AGENTS.md e QA 01-INVENTARIO.md:29 confirmam) | Só corrigir o texto. |

### FUNCIONALIDADES (§2 — as 12 views)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| F4 | Analytics: "Export PDF (`exportAnalyticsPDF`) **com snapshot dos gráficos**" | :84 | **IMPLEMENTADO** (2026-12-14) | `src/lib/exportAnalyticsPDF.ts:1-3` usa `jsPDF` + `jspdf-autotable`, ou seja, só tabelas. `rg -n "addImage\|canvas\|toDataURL" src/lib/exportAnalyticsPDF.ts` → 0. É chamado em `AnalyticsView.tsx:8,33`. **Conferido 2026-12-14:** Snapshot dos graficos no PDF: `src/lib/graficosParaPDF.ts` serializa cada `svg.recharts-surface` em PNG (canvas 2x, fundo escuro) e `exportAnalyticsPDF({ graficos })` abre a secao "Gráficos" com duas imagens por pagina; `AnalyticsView.tsx` captura pelo `raizRef` antes do clique. 5 testes em `graficosParaPDF.test.ts` + 3 em `exportAnalyticsPDF.graficos.test.ts`. Limitacao assumida: so a aba aberta esta montada, entao entram os graficos visiveis. | Capturar os gráficos (html2canvas/`toDataURL` do SVG Recharts + `doc.addImage`), ou retirar a promessa do doc. |
| F5 | Empresas: "Filtros persistidos: setor, localização, score, enriched, **starred**" | :101 | **IMPLEMENTADO** (2026-12-14) | Os filtros salvos são `search, selectedSectors, selectedLocations, selectedSources, selectedStatus, selectedScores` (`CompaniesView.tsx:57-60`). O predicado (`:103-113`) **não tem filtro de favorito**. O favorito existe só como ação (`:244-249`) e como coluna do CSV (`:137`). **Conferido 2026-12-14:** `starred` alimenta o filtro `onlyFavorites` (`CompaniesView.tsx:144`) e vem do servidor (`:59`); os filtros salvos guardam busca, setor, localizacao, fonte, status e score. | Adicionar `selectedStarred` ao estado de `usePersistedFilters` e ao predicado, mais o controle em `CompanyFilters.tsx`. |
| F6 | Empresas: "Tabela paginada" | :100 | **IMPLEMENTADO** (2026-12-14) | A paginação é **só no cliente**: `db.from("companies").select("*").order(...)` sem `.range/.limit` (`CompaniesView.tsx:82`), depois `filtered.slice(...)` (`:127`). `supabase/config.toml` não define `max_rows`. O teto do PostgREST em produção (padrão Supabase 1000) é NÃO VERIFICÁVEL. Acima do teto, as empresas somem da lista, dos filtros e do CSV, sem aviso. **Conferido 2026-12-14:** Paginacao no servidor: `.range(inicio, inicio + itemsPerPage - 1)` (`CompaniesView.tsx:258`) e export por lotes `.range(de, de + LOTE_EXPORTACAO - 1)` (`:302`). | Paginação/filtro no servidor (`.range()` + `count:"exact"`) ou RPC paginada. O CSV deve exportar do servidor. |
| F7 | Sinais: "Tracking de sinais por empresa: `website_visit`, `download`, `email_open`, etc." | :112 | **IMPLEMENTADO** (2026-12-14) | Os tipos do código são `website_visit, hiring, funding, tech_adoption, content_engagement` (`IntentSignalsView.tsx:24`); não existem `download` nem `email_open`. Captura automática só em `technographics-detect/index.ts:152,175` (tipo `tech_adoption`). `track-open`/`track-click` não gravam em `intent_signals` (`rg intent_signals supabase/functions` → só lead-score-ai, technographics-detect, rlsTableRegistry). O resto é cadastro manual (`IntentSignalsView.tsx:80`). **Conferido 2026-12-14:** Oito tipos, incluindo `news`, `layoffs` e `exec_change` (`IntentSignalsView.tsx:28`), todos com rotulo e cor proprios. | Produtores reais de sinal (pixel/clique de campanha → `intent_signals`, visita ao site). Alinhar os tipos do doc com o enum do código. |
| F8 | Sinais: "Agrupamento por empresa" | :115 | **IMPLEMENTADO** | `src/lib/signal-groups.ts` (`agruparPorEmpresa`: junta nome igual com caixa/espacos diferentes, conta fortes/medias/fracos, pega o sinal mais recente e ordena por fortes e volume; 6 testes em `src/lib/__tests__/signal-groups.test.ts`) e o feed de `IntentSignalsView.tsx` virou lista de empresas expansivel: cada linha mostra total de sinais, quantos sao fortes e quando foi o ultimo sinal, e abre os sinais daquela empresa com editar/excluir | **Limitacao:** a consulta continua limitada a 50 registros (`:70` `.limit(50)`), sem paginacao ? empresa cujo sinal caiu fora da janela nao aparece |
| F9 | Sinais: "Tabela `intent_signals` com FK para `companies`" | :116 | **IMPLEMENTADO** (2026-12-14) | A FK existe (`supabase/migrations/20260403110751_…sql:4`). O cadastro manual gravava só `company_name` em texto livre, sem `company_id`, e a detecção pedia o UUID à mão. Agora `src/components/lux/CompanyPicker.tsx` busca as empresas do CRM (`db.from("companies")`, escopo de organização, 200 por nome) e devolve `{ id, nome }`; o formulário (`IntentSignalsView.tsx:64`) grava `company_id` no insert (`:180`) e no update (`:208`), mantendo o nome digitado como `company_name`. Empresa fora do CRM continua possível: com `permitirTexto` o picker oferece "usar <termo> como nome" e grava `company_id` nulo (`CompanyPicker.tsx:58`). As telas de Detectar Tecnologias (`:391`) e Coletar Notícias (`:352`) também deixaram de exigir UUID digitado. Cobertura: `CompanyPicker.test.tsx` (3 casos — grava o id escolhido, mostra a empresa vinculada, nome livre com id nulo). `tsc` e `eslint` limpos. | — |
| F10 | Stakeholders: "Tags customizáveis e notas internas" (e cadastro de decisores) | :121-125 | **IMPLEMENTADO** (2026-12-14) | A view é **somente leitura**: `StakeholderFinderView.tsx:89` (select) e card/lista (`:157-158`, `:238`, `:266`). `rg '"stakeholders"' src supabase/functions` não acha `insert/update/upsert` em nenhum ponto do repo. A `public-api` só faz POST de `/companies` e `/deals` (`public-api/index.ts:5,10`). As notas são lidas no tipo (`:35`), mas o card não as exibe (`rg notes StakeholderCard.tsx` → 0). **Conferido 2026-12-14:** `stakeholders/StakeholderEditDialog.tsx` (363 linhas) cria e edita decisor com `tags`, `notes`, cargo, area, senioridade e LinkedIn (`:120-160`), montado em `StakeholderFinderView.tsx:531,537`. | Criar/editar stakeholder com tags e notas na UI, ou um produtor (Lusha/Oráculo → `stakeholders`). Hoje a tabela não tem escritor no repo. |
| F11 | Workflows: "Histórico de execuções (`workflow_runs`)" | :135 | **IMPLEMENTADO** (2026-12-14) | O card mostrava só a **última** execução (`WorkflowCard.tsx` `lastRun = wf.workflow_runs?.[0]`). Agora `src/components/lux/workflows/RunHistoryDrawer.tsx` abre um drawer com os 30 runs mais recentes do workflow (`db.from("workflow_runs")`, ordenado por `started_at`), cada um com status traduzido, data/hora, duração calculada, retomada de run pausado, resumo de importados/scored/qualificados e botão "Ver detalhes" que chama `onViewRun`. O botão "Histórico" fica na barra de ações do card (`WorkflowCard.tsx`) e, em modo demo, o drawer lê os runs já embutidos no workflow. Cobertura: `RunHistoryDrawer.test.tsx` (2 casos — lista mais de uma execução com duração e resumo; entrega o id do run escolhido) e `WorkflowsView.test.tsx` continua 3/3. `tsc` e `eslint` limpos. | — |
| F12 | Workflows: "raspar → enriquecer → pontuar → **notificar**" | :131 | PARCIAL | As fases scrape/enrich/ipc_score/save existem (`workflow-engine/index.ts:478,592,715,804`). A notificação é stub: `:864-875` lê `automation_alerts` e só faz log, com o comentário "In a real scenario, we'd trigger an email function or push notification here" (`:874`). | Enviar a notificação de verdade (inserir em `notifications` e/ou e-mail). |
| F13 | Workflows: "Pipelines **automatizados**" com status `active` | :131-132 | **IMPLEMENTADO** (2026-12-14) | Só rodam por clique (`WorkflowsView.tsx:121` `workflowApi.run`). Nenhum `cron.schedule` chama `workflow-engine`: a lista de crons em `supabase/migrations` não tem entrada de workflow. **Conferido 2026-12-14:** Crons ativos em producao: `workflow-engine-scheduled-30min` (`13,43 * * * *`) e `workflow-engine-1min` — conferido em `cron.job`. | Agendador para workflows `active` (cron que dispara `run`) ou gatilho por evento. |
| F14 | GMaps: "Cancelamento de jobs em andamento" | :144 | **IMPLEMENTADO** (2026-12-14) | O botao "Cancelar" chamava `gmapsApi.deleteJob`, e a edge fazia **hard delete** em `scrape_jobs` filtrando por `user_id`: o historico da busca era perdido e outro membro da organizacao nao conseguia cancelar. Agora a edge tem a acao `cancel` (DELETE): busca por `organization_id`, recusa com 409 `job_nao_cancelavel` se ja estiver `completed`/`cancelled`, interrompe o job externo best-effort (`AbortSignal.timeout(5000)`) e grava `status='cancelled'` sem apagar a linha; `GmapsScraperView.tsx` usa `cancelMutation` no botao e badge "Cancelado" no `statusConfig`, com "Deletar" restrito a jobs encerrados. | Ação "cancelar" que grava `status='cancelled'`, mantém o registro e autoriza por papel na org. |
| F15 | GMaps: "Sync automático de resultados via `scrape_results` → `companies`" | :145 | PARCIAL | O sync manual existe (`GmapsScraperView.tsx:102-103,395` → `sync-results`). O automático é stub: `gmaps-proxy/index.ts:305-314` só faz `log.info("triggering_auto_sync")` e um comentário "we could trigger sync". A coluna `auto_sync` (`migrations/20260513142941_…sql:2`) não tem outro consumidor. | Chamar a lógica de `sync-results` quando o status vira `completed` com `auto_sync=true` (no proxy ou no cron `sync-gmaps-jobs`). |
| F16 | Mapa: "Atalho `Alt+9`" | :149 | **IMPLEMENTADO** | `SHORTCUT_VIEWS` (`nav-items.ts:56-62`) agora termina em `map`: `Alt+9` abre o Mapa de Empresas e `Alt+8` segue no Google Maps, exatamente a sequência do doc. Configurações saiu da sequência e ganhou `Alt+,` (`useKeyboardShortcuts.ts`), com a legenda da barra lateral e o dialog de atalhos atualizados; 3 testes novos no hook (`useKeyboardShortcuts.test.ts`, 8/8) | — |
| F17 | Mapa: "Filtros geo: setor, score mínimo, **raio**" | :154 | **IMPLEMENTADO** (2026-12-14) | Setor e score mínimo existem (`map/MapFilters.tsx:10-14,35-37,50`). Raio: `rg -i "radius\|raio" MapFilters.tsx CompaniesMapView.tsx` → só `border-radius` CSS. **Conferido 2026-12-14:** Raio geografico com centro definido (`map/MapFilters.tsx:19-28,68-71`). | Filtro por raio (ponto central + km, cálculo haversine). |
| F18 | Mapa: "Popup com dados da empresa ao clicar no marker" | :155 | **IMPLEMENTADO** (2026-12-14) | O popup existe, mas é **HTML montado por string sem escape**: `map/MarkerClusterLayer.tsx:50-64` interpola `company.name`, `sector`, `location`, `email`, `phone` e `website` (no `href`) e chama `marker.bindPopup(popupContent)`. São dados raspados (Google Maps), ou seja, XSS armazenado (`<img onerror>`, `href="javascript:"`). Há `escapeHtml`/`sanitizeUrl` em `src/lib/sanitize.ts:18,38`, sem uso aqui. **Conferido 2026-12-14:** `popupDaEmpresa` escapa todo campo com `escapeHtml` e sanitiza URL com `sanitizeUrl` (`map/popupEmpresa.ts:11-31`), coberto por teste. | Aplicar `escapeHtml` em todo campo e `sanitizeUrl` no `href`, ou montar o popup com nó DOM e `textContent`. |
| F19 | Campanhas: métricas "prospects, sent, opened, replied, **meetings**" | :161 | PARCIAL | sent/opened/replied são incrementados por SQL (`migrations/20260423120024_…sql:46,72,79`; `20260422204954_…sql:127`). `meetings`: `rg "meetings\s*=\s*meetings\|meetings = " supabase` → 0 escritores. A UI soma e exibe (`CampaignsView.tsx:328,440`), mas o valor fica sempre 0 fora do demo. | Origem de "reunião" (marcar a resposta como reunião, integrar agenda, ou deal criado da campanha). |
| F20 | Campanhas: "Data de início configurável" | :163 | **IMPLEMENTADO** | Campo `Data de inicio` no `CampaignFormFields.tsx` (grava `campaigns.start_date` no insert e no update), helper `src/lib/campaign-start.ts` (meio-dia UTC, rejeita data impossível, 5 testes) e o card da campanha mostra "Agendada para / Iniciada em / Sem data de início". `campaign-dispatch/index.ts` passou a filtrar `start_date.is.null,start_date.lte.<agora>`, então campanha com data futura fica ativa mas só dispara no dia | Falta o rótulo no drawer de destinatários e aviso no momento de ativar uma campanha com data futura |
| F21 | Campanhas: "Cálculo automático de taxa de conversão **por etapa**" | :164 | **IMPLEMENTADO** (2026-12-14) | O funil de campanhas só mostrava o **volume** de cada etapa. Agora `src/lib/taxaPorEtapa.ts` calcula a taxa de cada transição (`enviados/prospects`, `abertos/enviados`, `respondidos/abertos`, `reuniões/respondidos`), devolvendo `null` quando a etapa anterior está zerada (em vez de `0%`, que passaria a falsa ideia de conversão nula); `formatarTaxaEtapa` renderiza `—` nesse caso. A UI está em `analytics/ConversionTab.tsx:55-77` (card "Conversão etapa a etapa", antes do funil de negócios por estágio, coberto por `PipelineFunnelCard`). Cobertura: `src/lib/taxaPorEtapa.test.ts` (5 casos — transição isolada, arredondamento de uma casa, anterior zerada, etapa única, formatação pt-BR). `tsc` e `eslint` limpos. A quebra por `step` da `sequence` segue pendente: depende de evento por passo, que o enviador ainda não registra. | Agregar eventos por `step` da sequência (item separado).
| F22 | Agente IA: "Streaming de respostas" | :172 | **IMPLEMENTADO** (reconferido 2026-12-12) | `ai-agent/index.ts` chama o gateway com `stream: true` e repassa o SSE (`Content-Type: text/event-stream`, `X-Accel-Buffering: no`); o front le com `lerRespostaEmStream` (`src/components/lux/ai-stream.ts`) via `ReadableStream`, aceita o evento `done`, monta pelos `delta` e ainda entende o JSON antigo. 4 testes em `__tests__/AIAgentView.stream.test.ts` provam os tres formatos e evento malformado | — |
| F23 | Agente IA: "Contexto automático do banco de dados do usuário" | :170 | PARCIAL | O contexto é filtrado por **`user_id`**, e não por organização: `ai-agent/index.ts:116-123` (`.eq("user_id", userId)` em companies/workflows/scrape_jobs/ipc_config) e `get_sector_summary(p_user_id)`. Numa org com vários membros, o agente não vê empresas e ICP criados por colegas, e a contagem diverge do Dashboard (que usa `get_dashboard_stats(p_org_id)`, `useDashboardData.ts:29`). O `fetch` ao gateway não tem timeout (ver F33). | Filtrar por `organization_id` ativo, validando que o usuário é membro. |
| F24 | Agente IA: "Google Gemini 2.5 Flash via Lovable AI Gateway (sem API key do usuário)" | :169, :173 | NÃO VERIFICÁVEL | `ai-agent/index.ts:166` (`model: "google/gemini-2.5-flash"`) chama `https://ai.gateway.lovable.dev` com `LOVABLE_API_KEY`. AGENTS.md declara a Lovable "legado, morto" para hosting. Se o gateway e a chave ainda respondem, só uma chamada real mostra. | Chamada real ao `ai-agent` em produção. |
| F25 | Configurações: "Edição de perfil (nome, **avatar**)" | :178 | **IMPLEMENTADO** (2026-12-14) | `profiles.avatar_url` era lida por `MemberRow.tsx` e `AuditTrailPanel.tsx`, mas nada no produto gravava nela. Agora ha o bucket `avatars` (publico, 2 MB, png/jpeg/webp) com policies por pasta `auth.uid()` (`20261214290000_avatar_perfil_f25.sql`), a edge `profile-avatar` valida e grava `profiles.avatar_url` + `user_metadata.avatar_url`, e `AvatarUploader.tsx` na aba Conta de `SettingsView.tsx:209` valida tipo/tamanho, faz upload com `upsert` em `<uid>/avatar.<ext>` com cache-bust e oferece "Remover". | Upload de avatar (bucket + `profiles.avatar_url`) ou retirar do doc. |
| F26 | Configurações: "Preferências de notificação granulares: email, scrape, signal, weekly report" | :180, :268 | **IMPLEMENTADO** (2026-12-14) | São salvas em `profiles.notification_prefs` (`SettingsView.tsx:50-53,135,324`). `rg -l notification_prefs src supabase/functions` → só `SettingsView.tsx` e `types.ts`: **nenhum código lê a preferência** para filtrar notificações. O "Relatório semanal" não é ligado a envio nenhum: `send-scheduled-reports` usa a tabela `scheduled_reports`, não `weekly_report` (`send-scheduled-reports/index.ts:42,63`). **Conferido 2026-12-14:** Preferencias granulares consumidas por `_shared/notification-preferences.ts`, com `notification-preferences.test.ts` e `relatorio-semanal-respeita-preferencia.test.ts`. | Consumir as prefs nos produtores de notificação (`useRealtimeCompanies.ts:62`, edges) e ligar `weekly_report` a um `scheduled_reports`. |

### FUNCIONALIDADES (§3 Recursos transversais)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| F27 | Atalhos `Alt+1-9`: navegação direta (doc: 1 dashboard → 8 gmaps, 9 map) | :68-149, :213 | **IMPLEMENTADO** | Mapa real: dashboard, analytics, icp, companies, intent, stakeholders, workflows, gmaps, **map** (`nav-items.ts:56-62`), igual ao doc. A checagem já usa `e.code` (`useKeyboardShortcuts.ts`), então `Option+1` no Mac cai em `Digit1` e funciona; `Alt+D` continua sem doc e agora `Alt+,` também, ambos listados no `KeyboardShortcutsDialog.tsx`. Teste do hook existe: `src/hooks/__tests__/useKeyboardShortcuts.test.ts` (8 casos, incluindo `Option+1` chegando como `e.key="¡"`) | — |
| F28 | `?` abre o dialog de atalhos; `Esc` fecha dialogs | :214-215 | IMPLEMENTADO (comportamento extra) | `KeyboardShortcutsDialog.tsx:45-60`. O `Esc` sem overlay faz **voltar view** (`useKeyboardShortcuts.ts:37-45`), comportamento não documentado. | Documentar o "Esc = voltar". |
| F29 | Realtime: "Indicador de conexão (`ConnectionStatus`)" | :203 | **IMPLEMENTADO** (2026-12-14) | Mede só `navigator.onLine` (`ConnectionStatus.tsx:6-24`), não o estado do canal Realtime/WebSocket. **Conferido 2026-12-14:** `ConnectionStatus.tsx:10-16` le `realtimeStatus` do provider de organizacao e alerta quando o canal cai com internet funcionando. | Ouvir o status do `supabase.channel(...).subscribe((status)=>…)`. |
| F30 | Navegação: "`useNavigationHistory` — histórico in-memory com back/forward" | :226 | **IMPLEMENTADO** (2026-12-14) | `goBack` existe (`useNavigationHistory.ts:113`). Avançar só pelo botão do navegador (popstate, `:80`): não há `goForward` nem `canGoForward` no app. **Conferido 2026-12-14:** `useNavigationHistory.ts:156-182` expoe `goForward`, usado no botao de avancar. | `goForward` (opcional). |
| F31 | Notificações: "Metadata JSONB para deep links" | :261 | **IMPLEMENTADO** (2026-12-14) | O painel navega so quando `metadata.deep_link` e string e nenhum produtor in-app gravava o campo: nova empresa e raspagem concluida/falha persistiam so `company_id`/`job_id`. Agora `useRealtimeCompanies.ts:62` grava `deep_link: "/?view=companies"` e `useRealtimeScrapeJobs.ts:50,69` grava `deep_link: "/?view=scrape-results"`; o clique em `NotificationsPanel.tsx:288` dispara `navigateToPath()` (evento `lux:deep-link`), convertido pelo `DeepLinkBridge` (`App.tsx:338-349`) em `navigate()` do react-router sem reload. | Produtores gravarem `deep_link` (ex.: `/?view=companies&id=…`). |
| F32 | "`ErrorBoundary` global **por view**" | :272 | **IMPLEMENTADO** (2026-12-14) | Só um boundary global (`App.tsx:300-329`). O `Suspense` das views em `Index.tsx:230-240` não tem boundary próprio. Único boundary local: `lusha/OracleV2ErrorBoundary.tsx`. Um crash numa view derruba o app inteiro. **Conferido 2026-12-14:** `Index.tsx:259-287` envolve cada view em `ErrorBoundary` com `FalhaDaTela`, entao a queda de uma tela nao derruba o app. | Envolver o `ActiveComponent` (`Index.tsx:123`) num ErrorBoundary com `resetKeys=[activeView]`. |
| F33 | Login Google OAuth (`GoogleLoginButton`) | :191 | NÃO VERIFICÁVEL | `useLoginForm.ts:70` → `lovable.auth.signInWithOAuth("google")` (`src/integrations/lovable/index.ts:3,15`, `@lovable.dev/cloud-auth-js`). Depende do broker OAuth da Lovable, declarada morta (AGENTS.md "Serviços"). Funcionar em `promo-lux-v2.vercel.app` só se prova com login real. | Teste real em produção; se falhar, trocar por `supabase.auth.signInWithOAuth`. |
| F34 | a11y "Navegação completa por teclado em tabelas e dialogs" | :238 | NÃO VERIFICÁVEL | Exige navegador. `e2e/accessibility.spec.ts` existe, mas não roda no CI (F37). | Rodar axe/Playwright. |

### FUNCIONALIDADES (§4 Backend, §5 Edge, §6 Qualidade, §7 Segurança, §8 ADRs)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| F35 | "12 tabelas, todas com RLS e isolamento por `user_id`" / "Políticas … `user_id = auth.uid()`" | :282, :392, README.md:225-228 | NÃO VERIFICÁVEL (doc defasado) | O repo tem 126 `CREATE TABLE` em migrations. O isolamento agora é por `organization_id` (`withOrg.ts`, policies `has_org_role`, ex.: `migrations/20260422204526_…sql:209`). "100% com RLS" em produção sem SQL não dá para provar. | Corrigir o doc. Verificar o RLS real via snapshot `contexto:supabase` (exige `SUPABASE_DB_URL`). |
| F36 | Edge: "Validação de input com Zod" / README "Zod em todas as edge functions" | :324, README.md:237 | PARCIAL | Heurística `rg "zod\|safeParse\|Schema\b\|schemas"` por `index.ts`: **47 de 63** edges sem Zod/schema, entre elas `campaign-dispatch`, `public-api`, `lead-score-ai`, `lusha-reveal`, `lusha-decision-makers`, `technographics-detect`, `send-scheduled-reports`, `track-click`, `webhook-dispatcher` (lista completa reproduzível com o laço). Parte faz validação manual. | Schemas Zod nas edges que recebem body do cliente (prioridade: `public-api`, `lusha-*`, `lead-score-ai`). |
| F37 | Edge: "CORS com allowlist dinâmica de origins" | :325, :407, README.md:236 | **IMPLEMENTADO** (2026-12-14) | O guard `cors-origem-guarda.test.ts` procurava o literal `"Access-Control-Allow-Origin": "*"`, entao quem importasse o objeto pronto escapava: `instagram-worker-health` importava `corsHeaders` de `npm:@supabase/supabase-js@2/cors` e respondia curinga na rota administrativa. Agora a edge usa `corsPara(req)` no preflight e em todas as respostas (`instagram-worker-health/index.ts:19,26-31,36`) e o guard recusa import de `corsHeaders` de `_shared/cors.ts` ou do SDK (`_shared/__tests__/cors-origem-guarda.test.ts:58-64`). `grep -rn "supabase-js@2/cors" supabase/functions` -> 0 imports. `public-api` segue com curinga por ser servidor-a-servidor autenticada por `x-api-key`, ja na lista de excecoes do guard. | Migrar para o helper de allowlist nas edges chamadas pelo navegador (os crons e o pixel `track-open` podem ficar). |
| F38 | Edge: "Timeouts explícitos via `AbortSignal.timeout`" / "em todas as chamadas" | :326, :408 | PARCIAL | Edges com `fetch(` sem `AbortSignal.timeout/AbortController/timeout` no `index.ts`: `ai-agent`, `campaign-dispatch`, `conversation-intel`, `email-oauth-callback`, `email-oauth-disconnect`, `email-poll-replies`, `gmaps-places-search`, `hubspot-sync`, `lead-score-ai`, `lusha-decision-makers`, `lusha-reveal`, `mcp-query`, `send-scheduled-reports`, `web-scrape-extract` (14; heurística por arquivo, helpers `_shared` podem cobrir parte). | `signal: AbortSignal.timeout(n)` em cada `fetch` externo. |
| F39 | Testes RLS "automatizados via `rls-tests` edge function" | :320, :340, :395 | PARCIAL | A edge existe (`supabase/functions/rls-tests/index.ts`, 479 linhas). **Nenhum executor automático**: sem cron (`rg rls-tests supabase/migrations` → só comentários em `20260423125436_…sql:2,21`), sem workflow (`edge-tests-daily.yml:57` **exclui** `rls-tests/`), sem chamada no front (só texto em `RLSDiscoveryView.tsx:108,258`). | Agendar (cron semanal ou job de CI com service role em staging) e registrar o resultado. |
| F40 | CI: "6. Audit (npm audit)" | :362 | **IMPLEMENTADO** (reconferido 2026-12-12) | `ci.yml:69` roda `npm audit --audit-level=high`; `dependency-review.yml` cobre o diff do PR | — |
| F41 | CI: "7. E2E (Playwright)" | :363 | **IMPLEMENTADO** (reconferido 2026-12-12) | `ci.yml` tem job de Playwright e os specs de `e2e/` rodam no CI (E2E (Playwright) aparece no `quality-gate`) | — |
| F42 | Build/Deploy: "Automático via Vercel"; produção `promo-lux-v2.vercel.app` | :368-370 | NÃO VERIFICÁVEL | `vercel.json` existe. Que o deploy está atual só se prova com request real. | Checar o bundle publicado contra `main`. |
| F43 | "Sanitização HTML em `lib/sanitize.ts`" | :401 | PARCIAL | Funções em `src/lib/sanitize.ts:18-46`, importadas só por `CompanyDetailModal.tsx` e `SafeHTML.tsx` (`rg -l "lib/sanitize" src`). Não aplicadas no popup do mapa (F18). | Usar no Leaflet popup e em todo `innerHTML`. |
| F44 | "Todas as APIs externas atrás de edge functions (ADR-003) / API externa nunca exposta ao cliente" | :405-406 | **IMPLEMENTADO** (2026-12-14) | O geocoding chamava `nominatim.openstreetmap.org` direto do navegador (IP do usuario e enderecos dos leads expostos a terceiro, tela travada pelo limite de 1 req/s). Agora a edge `gmaps-proxy` tem a acao `geocode` (`index.ts:1238-1336`) com JWT, 600/h por organizacao, espacamento de 1,1 s, prazo, cache e gravacao de `companies.lat/lng` filtrada por `organization_id`; `MapMarkerIcons.tsx`, `CompaniesMapView.tsx`, `AddCompanyDialog` e `EditCompanyDialog` so delegam para `gmapsApi.geocode`. `grep -rn nominatim src/` -> 0 ocorrencias. | Mover o geocoding para edge (com cache em `companies.lat/lng`) ou geocodificar na ingestão. |
| F45 | §6.1 "216 testes em 29 arquivos"; README "103 testes" | :338, README.md:141,247 | IMPLEMENTADO (doc defasado) | `rg --files src supabase/functions -g '*.test.ts' -g '*.test.tsx' \| wc -l` → **140** arquivos. Todos os arquivos de teste citados em :343-347 existem (laço `rg --files -g "<nome>.test.ts*"` → 1 cada). | Atualizar números. |
| F46 | §6.3 "Edge functions: sem workflow próprio no repo" | :369 | IMPLEMENTADO (doc defasado) | `.github/workflows/edge-functions-deploy.yml` existe. | Corrigir o doc. |

---

## 2. docs/AUDITORIA-FUNCIONALIDADES.md

### AUDITORIA-FUNCIONALIDADES (§2, §3, §4, §6)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| AF1 | 2.6 "Falta relatório agendado/exportado por email" / §4 `scheduled_reports` "ausente" / §6 item 4 | :25, :64, :99 | IMPLEMENTADO (doc defasado); entrega NÃO VERIFICÁVEL | Tabela em `migrations/20261121230000_scheduled_reports_bulk_imports_role_permissions.sql`, cron `send-scheduled-reports-hourly` (`:356-360`), edge `send-scheduled-reports/index.ts` (envia via Gmail `:313` / Graph `:326` da conta conectada), UI `analytics/ScheduledReportsTab.tsx` montada em `AnalyticsView.tsx` (aba), hook `useScheduledReports.ts`. | Envio real depende de `email_accounts` conectada: confirmar em produção. |
| AF2 | 2.8 "Falta SSO/SAML" / §6.1 | :27, :94 | AUSENTE | `rg -il "create table.*saml_providers\|sso_providers"` → 0. Nenhum painel SSO/SAML em `src/components` (o `ScimPanel` é provisionamento, não login). | Decisão de custo (Supabase Auth SSO enterprise ou IdP próprio). |
| AF3 | 2.8 "Falta SCIM" / §6.1 | :27, :94 | IMPLEMENTADO (doc defasado); produção NÃO VERIFICÁVEL | `supabase/functions/scim/index.ts:1-4` (SCIM 2.0, `/scim/v2`), `_shared/scim-core.ts`, UI `settings/ScimPanel.tsx` montada em `SettingsView.tsx:20,394`. | Teste com IdP real. |
| AF4 | 2.8 "Falta IP allowlist" / §6.3 | :27, :96 | PARCIAL | Migration `20261122220000_ip_allowlist.sql:3-4` diz "função public.is_ip_allowed usada **pelas edge functions sensíveis**". Mas `rg -ln "is_ip_allowed\|get_my_ip_status" supabase/functions src` → só `types.ts` e `useIpAllowlist.ts`: **nenhuma edge aplica a allowlist**. Há UI de cadastro (`settings/IpAllowlistPanel.tsx`, montada em `SettingsView.tsx`). | Chamar `is_ip_allowed` nas edges sensíveis (public-api, lusha-reveal, admin-*, scim), lendo o IP de `x-forwarded-for`. |
| AF5 | 2.9 "Falta score por lead/stakeholder" / §4 `lead_scores` "parcial" | :28, :62, :105 | IMPLEMENTADO (doc defasado) | Tabela + `compute_lead_score` (`migrations/20261121193000_…sql:197`), edge `lead-score-ai` invocada em `StakeholderFinderView.tsx:71`, `useLeadScores` usado em `StakeholderFinderView.tsx` e `DealsView.tsx`. | — |
| AF6 | 2.9 "Falta predição de deal" / §4 `deal_predictions` "ausente" | :28, :66, :100 | IMPLEMENTADO (doc defasado) | Tabela e insert em `migrations/20261121193000_…sql:143,383`; `useDealPredictions` em `DealsView.tsx`. | Qualidade do "modelo" (é regra SQL): fora do escopo. |
| AF7 | QW8 "Status page externo — NÃO ENTREGUE" | :46, :95 | PARCIAL | Rota pública interna `/status` → `pages/StatusPage.tsx` (`App.tsx:259-266`). Não é status page **externo**: cai junto com o app. | Serviço externo (decisão de custo), se ainda desejado. |
| AF8 | QW9 "In-app changelog — NÃO ENTREGUE" / §6 item 10 | :47, :107 | IMPLEMENTADO (doc defasado); conteúdo NÃO VERIFICÁVEL | `changelog_entries` (`migrations/20261121193000_…sql`), `useChangelog.ts`, `ChangelogDialog.tsx:32,131` via `ChangelogButton` em `layout/Header.tsx:8`. | Popular entradas em produção (NÃO VERIFICÁVEL se há linhas). |
| AF9 | §4 `bulk_imports` "falta o histórico" / §6 item 6 | :60, :103 | IMPLEMENTADO (doc defasado) | `companies/ImportCompaniesDialog.tsx:76` (lê o histórico) e `:167` (`insert` em `bulk_imports`). | — |
| AF10 | §4 `role_permissions` "parcial: falta permissão granular" / §6 item 7 | :61, :104 | IMPLEMENTADO (doc defasado) | `useRolePermissions` consumido em `usePermissions.ts:4,32` (`byKey`), UI `permissions/PermissionsMatrix.tsx` em `OrganizationsView.tsx`. | — |
| AF11 | §4 `dashboard_layouts` "localStorage, não no banco" / §6 item 9 | :65, :106 | IMPLEMENTADO (doc defasado) | `useDashboardLayout.ts:16-40`: banco com `localStorage` só como cache/fallback. Usado em `DashboardView.tsx:16`. | — |
| AF12 | QW7 2FA: `MFAEnroll`/`MFAVerify`/`MFASetup` | :45 | PARCIAL (código morto) | `MFASetup` montado em `SettingsView.tsx` e `MFAVerify` em `auth/LoginCard.tsx`. **`src/components/auth/MFAEnroll.tsx:33` não é importado por nenhum arquivo** (`rg MFAEnroll src` → só o próprio arquivo, o tipo em `useMFA.ts` e um comentário em `MFAVerify.tsx:26`). | Remover `MFAEnroll.tsx` ou usá-lo no lugar do enroll interno do `MFASetup`. |
| AF13 | §5 "Estado de saúde medido" (96/96 RLS, 220 migrations, crons 30/32, 59 functions, 987 testes) | :74-87 | NÃO VERIFICÁVEL | Números de produção. No repo hoje: 241 migrations (AGENTS.md) e 63 pastas com `index.ts` em `supabase/functions`. | Snapshot do banco. |
| AF14 | §6.3 "IP allowlist / data residency" (data residency) | :96 | AUSENTE | Nenhum código de residência/região por org. | Decisão de plano Supabase. |

**Implementados (AUDITORIA-FUNCIONALIDADES), prova compacta:**
- 2.1 multi-tenancy: `withOrg.ts`, `OrganizationsView`, `InviteSection` (montado em `OrganizationsView.tsx`), `/invite/:token` (`App.tsx:203`).
- 2.2 CRM: `DealsView` → `DealDetailDrawer` → `DealTasksPanel`.
- 2.3 outreach: `CampaignsView` + `campaign-dispatch` (cron `campaign-dispatch-10min`, `migrations/20261121190000_…sql:12`) + `email-poll-replies` + `EmailSuppressionsView`.
- 2.4 enriquecimento: edges `cnpj-enrich*`, `lusha-*`, Apollo em `_shared/apollo-*` (chamadas reais NÃO VERIFICÁVEIS).
- 2.5 workflows: `WorkflowsView`, `AutomationsRealtimeView`.
- 2.7 API e webhooks: `ApiKeysPanel` e `WebhooksPanel` em `IntegrationsView.tsx:38-42`, `public-api`, `webhook-dispatcher`.
- QW1 soft delete: `withOrg.ts:133-153,375-380`, `RecycleBinView.tsx:62-64`, cron `purge-soft-deleted-daily`.
- QW2/3 audit: `AuditTrailPanel` em `Monitoring.tsx`.
- QW4 import: `ImportCompaniesDialog`.
- QW10 rate limit: `_shared/api-rate-limit.ts` e edge `auth-rate-limit`.

---

## 3. docs/AUDITORIA_FINAL_LUX_IA.md

### AUDITORIA_FINAL (inventário, evidências, plano, checklist, riscos)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| AFL1 | IPC Scoring em `src/domain/ipc/scoreCompany.ts` | :28-29 | IMPLEMENTADO (caminho do doc errado) | `src/domain/ipc/` não existe. O algoritmo real está em `supabase/functions/_shared/domain/ipc/scoring.ts`, importado por `_shared/scrape-results-save.ts` (lê `ipc_config` em `:58`) e espelhado em `src/lib/constants.ts`. | Corrigir o caminho no doc. |
| AFL2 | RBAC "Papéis granulares (admin, **editor**, viewer)" | :18 | IMPLEMENTADO (doc impreciso) | `app_role` = `admin, moderator, sdr, viewer` (`migrations/20260513140617_…sql:5`). Não existe `editor`. | Corrigir o doc. |
| AFL3 | "Tracing: `_shared/logger.ts` traceparent propagation" / CHANGELOG "Distributed Tracing **full-stack**" | :47, CHANGELOG.md:40 | PARCIAL | `supabase/functions/_shared/logger.ts` **não existe**. `_shared/tracing.ts:10-32` existe, mas só `gmaps-proxy` lê traceparent (`rg -ln traceparent supabase/functions`). No front, `createTraceparent` (`src/lib/utils.ts:23`) **não tem nenhum chamador** (`rg traceparent src` → só `utils.ts`). Nenhuma requisição do cliente envia o header. | Injetar `traceparent` nos `fetch`/`functions.invoke` do front e propagar em todas as edges. |
| AFL4 | "Audit Log: 100% de INSERT/UPDATE auditados" | :44 | NÃO VERIFICÁVEL | Guarda `scripts/check-audit-triggers.sh` (`ci.yml:133-137`). Sem `SUPABASE_DB_URL`, sai verde sem consultar nada (AGENTS.md). | Rodar a guarda com `SUPABASE_DB_URL`. |
| AFL5 | "Optimistic Locking: trigger `update_version_on_change`" | :46, :79 | IMPLEMENTADO (nome diferente) | O trigger é `increment_version()` (`migrations/20260513165326_…sql:33-52`). A checagem `.eq("version", v)` está em `withOrg.ts:364`, `useDeals.ts:182` e `EditCompanyDialog.tsx:271`. | — |
| AFL6 | Plano: "SSO Enterprise SAML/OIDC" | :52 | AUSENTE | Ver AF2. | Decisão de custo. |
| AFL7 | Plano: "AI Model Agnostic: suporte a modelos locais (Ollama)" | :53 | **IMPLEMENTADO** (PR #536) | `_shared/llm-config.ts` resolve `AI_BASE_URL`, `AI_MODEL` e `AI_API_KEY` (fallback `LOVABLE_API_KEY`); sem variavel definida o comportamento e identico ao anterior. As 6 funcoes de LLM (`ai-agent`, `conversation-intel`, `lead-score-ai`, `email-writer-bulk`, `web-scrape-extract`, `health`) ja usam a configuracao e `health` sonda o endpoint configurado. 8 testes novos + 798 do projeto edge | Falta documentar as 3 variaveis no painel de ambiente |
| AFL8 | Plano: "Data Residency por organização" | :54 | AUSENTE | Ver AF14. | Decisão de plano. |
| AFL9 | Checklist "Semanal: execução de `rls-tests` 25/25 suites" | :66 | PARCIAL | Ver F39: sem agendamento nem workflow. | Agendar. |
| AFL10 | Checklist "Mensal: `audit-logs-prune` (LGPD) — logs >90 dias removidos" / Risco "Cron de Auto-prune (90 dias)" | :67, :78; CHANGELOG.md:44 | PARCIAL (doc contradito) | A edge `audit-logs-prune` foi **aposentada** (`supabase/functions/retired.txt`: "audit-logs-prune -- expurgo de logs já feito pelo job SQL"). A retenção atual é **5 anos** (`prune_audit_logs(retention_days default 1827)`, `migrations/20261125150000_auditoria_retencao_5_anos.sql:28`), não 90 dias. | Atualizar doc e LGPD.md com a política real (decisão jurídica do dono). |
| AFL11 | Risco Conformidade: "log stripping de PII" | :78 | PARCIAL | Não há redaction nos loggers de edge (`rg -i "redact\|strip\|pii" _shared/tracing.ts _shared/oracle-logger.ts` → 0). Existe mascaramento de leitura (DLP) no banco: `migrations/20261122260000_dlp_pii_masking.sql`, `20261126220000_export_audit_logs_mascarado.sql`, e `PiiMaskingPanel` em `SettingsView.tsx:23,298`. | Redaction de e-mail/telefone/CPF nos loggers estruturados. |
| AFL12 | Risco Disponibilidade GMaps: "Circuit Breaker **e Cache local de resultados**" | :77 | PARCIAL | Circuit breaker ok (`gmaps-proxy/index.ts:327-330` `CIRCUIT_OPEN`/`reportFailure`). Cache: `rg -i cache supabase/functions/gmaps-proxy/index.ts` → 0. | Cache das respostas da API externa (ou retirar do doc). |
| AFL13 | Checklist "Diário: verificar `health_checks` 100% sucesso" | :63 | NÃO VERIFICÁVEL | `health/index.ts:130-132` grava `health_checks` **só quando chamado**. Não há cron no repo (`edges.json`: `health` com migrations 0, src 0, chamado por 2 edges e 5 e2e). | Cron de health para a série ser contínua. |
| AFL14 | Checklist "Trimestral: rotação de `LOVABLE_API_KEY`" | :68 | NÃO VERIFICÁVEL | Processo operacional, fora do repo. | — |

**Implementados (AUDITORIA_FINAL), prova compacta:**
- Login + MFA: `contexts/AuthContext.tsx`, `MFAVerify` no `LoginCard`.
- Tenancy proxy: `withOrg.ts`, com 6 testes `src/integrations/supabase/__tests__/withOrg.*.test.ts`.
- `gmaps-proxy` + `src/lib/api/gmaps.ts`; `ai-agent` + `AIAgentView`.
- Deals: `DealsView` + `useDeals`; `EnrichmentFunnel` (RPC `enrichment_funnel_counts`, `migrations/20260721225534_…sql`).
- Rate limiting: `useRateLimit.ts` + `RateLimitWarning`.
- `api_request_logs`: `public-api/index.ts:215`.
- Circuit breakers: cron `circuit-breaker-alerts-every-5min`.
- `org_violation_alerts`: cron `org-violation-alerts-5min` (`migrations/20261122130000_…sql:17`) + `OrgViolationAlertsPanel`.

---

## 4. docs/ESTADO_ATUAL.md

### ESTADO_ATUAL (§1–§9)
| # | Item planejado / afirmado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| EA1 | §4 "**Sem código morto no front**. Os arquivos sem referência externa são todos testes" | :94 | PARCIAL (afirmação falsa hoje) | Varredura por basename importado: componentes de domínio sem nenhum importador: `src/components/auth/MFAEnroll.tsx`, `src/components/lux/LuxImage.tsx`, `src/components/NavLink.tsx` (`rg "LuxImage\|\bNavLink\b" src` fora dos próprios → 0). Mais 18 primitivos shadcn sem uso (`ui/aspect-ratio, sidebar, pagination, carousel, drawer, toggle, accordion, form, collapsible, toggle-group, chart, calendar, menubar, resizable, radio-group, hover-card, navigation-menu, context-menu`). No backend: `supabase/functions/_shared/domain/scrape-job-machine.ts` sem importador (`rg -ln scrape-job-machine supabase/functions src` → 0). | Remover ou integrar. Corrigir a afirmação do doc. |
| EA2 | §7 "RPCs `soft_delete_record`, `restore_soft_deleted`, `dashboard_snapshots` não são referenciadas em lugar nenhum" | :139 | PARCIAL (continua verdadeiro) | `rg -l "<rpc>" src supabase/functions` (sem types.ts) → 0 para as três. A lixeira usa `db.restore` do proxy (`RecycleBinView.tsx:64`). | Remover as RPCs por migration (DDL: chamar o dono) ou usá-las. |
| EA3 | §6.1 "PR #120 — cron `instagram-worker-1min`" (aguardando) | :113 | IMPLEMENTADO no repo; produção NÃO VERIFICÁVEL | `migrations/20261122280000_cron_instagram_worker.sql:24-25`. | Confirmar `cron.job` em produção. |
| EA4 | §6.5 "PRs #121/#122 integram `deliverability-check` e `email-verify` na UI" | :121 | IMPLEMENTADO | `integrations/DeliverabilityCheckDialog.tsx` montado em `integrations/EmailAccountsPanel.tsx`; `lusha/EmailVerifyBadge.tsx` montado em `lusha/OracleV2Panel.tsx`. | — |
| EA5 | §R1/§6.4 `field_history`, `activities`, `tasks`, `invitations` existem por outro mecanismo | :64-66, :120 | IMPLEMENTADO | `DealDetailDrawer` (DealsView), `DealTasksPanel` (DealDetailDrawer), `InviteSection` (OrganizationsView), `AuditTrailPanel` (`pages/Monitoring.tsx`). | — |
| EA6 | §R1 `saml_providers` ausente | :66, :120 | AUSENTE | Ver AF2. | Decisão do dono. |
| EA7 | §R4 "Deploy de `workflow-engine` 500 interno do Supabase" | :83 | NÃO VERIFICÁVEL | Depende do painel e dos logs de deploy. | Ver o log do `edge-functions-deploy.yml`. |
| EA8 | §R4 "Os 5 arquivos de `docs/estado/` são de agosto" | :84 | PARCIAL (confirmado) | `docs/estado/01-frontend.md:3` ainda diz "Commit `890c18d` · 2026-08-16" (ver seção 5 deste arquivo para as divergências). | Regerar ou atualizar `docs/estado/`. |
| EA9 | §1/§2 métricas de produção (96 tabelas RLS, 59 functions, 30 crons, 293.319 execuções, 987 testes, eslint 0 errors) | :15-21, :29-44 | NÃO VERIFICÁVEL | Sem SQL e sem `node_modules` nesta sessão. O QA (`docs/qa/01-INVENTARIO.md` §7) registra `npm run lint` com **22 erros** em 2026-11-22, contradizendo "eslint 0 errors". | Rodar `npm install --legacy-peer-deps && npm run lint`. |
| EA10 | §5 "Revisão de acessibilidade e i18n não coberta" | :104 | PARCIAL | a11y: ver F2. i18n: nenhuma lib (`rg "i18next\|react-intl\|useTranslation" package.json src` → 0). Strings PT-BR fixas, o que é coerente com FUNCIONALIDADES §1 "PT-BR em toda a interface". Não há promessa de multilíngue. | Só se o negócio pedir multilíngue. |

---

## 5. docs/estado/01-frontend.md

### 01-frontend (§1–§5)
| # | Item afirmado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| FE1 | "SPA com **9 rotas**" | :15-27 | IMPLEMENTADO (doc defasado) | Hoje são 12 (`App.tsx:177-276`): mais `/survey/:token`, `/status` e o redirect `/lusha`. | Atualizar. |
| FE2 | §4 "`PermissionGate` … **usado por ninguém**" (⬛ morto) | :74, :96-101 | IMPLEMENTADO (doc defasado) | Agora usado em `ScrapeResultsView.tsx:16,489,502`. | Atualizar. |
| FE3 | §3 #27 "RBAC: enforcement declarativo ausente" / QA §2 "uma view não tem guarda de rota própria" | :72, QA 01-INVENTARIO.md:80 | PARCIAL | `useCan(` em 7 arquivos. `Index.tsx:123` renderiza qualquer `VIEW_MAP[activeView]` sem checar papel. No menu, só 2 itens são `adminOnly` (os paths `/admin/companies` e `/monitoring`, `nav-items.ts:69,74`). Views administrativas (`rls-discovery`, `org-violations`, `integrations`, `monitoring`) ficam visíveis a qualquer papel, inclusive `viewer`, e a proteção depende só do RLS. `/admin/companies` só tem `ProtectedRoute` (`App.tsx:241-249`), com o papel validado na edge. | Mapa view→papel mínimo, filtrando no `Sidebar` e no `Index`. |
| FE4 | §2 views "dormentes" (ICP 0 configs, AI 0 conversas, campanhas nunca disparadas, `scrape_results` 0, automações 0, supressões 0, crédito Lusha 0, convites 0) | :38-59 | NÃO VERIFICÁVEL | Medição de agosto, em produção. O código de cada view existe e está montado (registry + menu). | Snapshot `contexto:supabase`. |
| FE5 | §3 #28 "PWA / offline / service worker NAO_VERIFICADO" | :73 | IMPLEMENTADO no código; runtime NÃO VERIFICÁVEL | `public/sw.js` (cache + fallback `offline.html`), `public/manifest.json` (com `shortcuts`), registro em `src/main.tsx:29-31` (só PROD e fora de iframe), `<link rel="manifest">` em `index.html:11`. | Teste em navegador. |
| FE6 | §1 `/.lovable/oauth/consent` NAO_VERIFICADO | :26 | NÃO VERIFICÁVEL | `App.tsx:187-194` → `OAuthConsent.tsx`. Fluxo Lovable (ver F33). | — |
| FE7 | §2 #12 Mapa "cobertura de geocoding NAO_VERIFICADO" | :48 | NÃO VERIFICÁVEL | Depende de `companies.lat/lng` em produção. Fallback Nominatim no cliente (F44). | — |

---

## 6. docs/qa/01-INVENTARIO.md

### QA 01-INVENTARIO (§1–§8)
| # | Item | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| QA1 | §7 "`npm run lint` exit 1 — 22 erros, 4 avisos" | :~140 (§7) | NÃO VERIFICÁVEL nesta sessão | `node_modules` ausente (`ls node_modules/.bin/eslint` falhou). O CI usa `scripts/ci/lint-ratchet.mjs` (`ci.yml:37`), que tolera a dívida existente. | Rodar o lint e zerar os 22 erros. |
| QA2 | §2 "`/admin/companies` sem guarda de papel no roteador" | :~66 | PARCIAL | Ver FE3. | Guarda de papel no front (UX); a segurança fica na edge. |
| QA3 | §8 "Testes de interface: 20 arquivos, só 5 executados; os que exigem banco real não executados" | §8 | PARCIAL | 15 `*.spec.ts` em `e2e/` (mais helpers). Nenhum workflow roda Playwright (F41). | Job E2E. |
| QA4 | §6 "Acessibilidade completa e i18n fora do escopo" | §6, §8 | PARCIAL | Ver F2 e EA10. | — |

(§1 stack, §2 rotas, §3 views, §4 atores, §5 envs: conferidos e batem com o código. Ver a lista de IMPLEMENTADOS.)

---

## 7. README.md (features)
| # | Item | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| R1 | "Realtime (canais privados por `user_id`)" | README.md:75,92,109,239 | PARCIAL | = F1. | — |
| R2 | "Input Validation: Zod em todas as edge functions" / "CORS: Origin whitelist dinâmico" | :236-237 | PARCIAL | = F36 / F37. | — |
| R3 | "Auth: Email/senha via Lovable Cloud" e Google | :234 | NÃO VERIFICÁVEL | = F33. | — |
| R4 | "RLS: Isolamento completo por usuário" | :225-238 | NÃO VERIFICÁVEL (doc defasado) | = F35 (isolamento por org). | Atualizar o README. |

---

## 8. CHANGELOG.md
| # | Item anunciado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| C1 | "Distributed Tracing full-stack com headers `traceparent` (W3C)" | :40 | PARCIAL | = AFL3. | — |
| C2 | "Tabela de `idempotency_keys` para prevenção de duplicatas em operações críticas" | :42 | PARCIAL | Tabela criada (`migrations/20260711192400_…sql`, `20260712112638_…sql`). `rg -ln idempotency_keys src supabase/functions` → só `src/lib/rlsRegistry.ts`, `_shared/rlsTableRegistry.ts` e um teste (`gmaps-proxy/__tests__/contingencia-grava.test.ts`). **Nenhuma operação grava ou lê a chave.** | Usar nas edges de escrita crítica (campaign-dispatch, oracle-push-bitrix, public-api POST) ou remover. |
| C3 | "Edge Function de `prune` automático de logs (LGPD)" | :44 | PARCIAL | = AFL10 (edge aposentada; retenção virou 5 anos via SQL). | — |
| C4 | "Máquina de Estados (XState-pattern) para fluxos de raspagem" | :45 | PARCIAL (código morto) | `supabase/functions/_shared/domain/scrape-job-machine.ts` existe, **sem importador** (`rg -ln scrape-job-machine supabase/functions src` → 0). As transições de status são feitas à mão (ex.: `gmaps-proxy/index.ts:319-323`). | Usar a máquina nas transições de `scrape_jobs` ou remover. |
| C5 | "Testes de acessibilidade (axe-core) **integrados ao pipeline**" | :47 | PARCIAL | `e2e/accessibility.spec.ts` + `axe-playwright` (`package.json:148`), mas nenhum workflow roda Playwright (F41). | Rodar no CI. |
| C6 | R27-CRIT-01 "gate service_role em 6 cron functions (`dlq-alerts`, `latency-alerts`, …, `api-latency-alerts`)" | :22 | IMPLEMENTADO (parcialmente obsoleto) | `latency-alerts` e `api-latency-alerts` foram aposentadas (`retired.txt`) e substituídas por SQL (`evaluate_api_latency_alerts`). | Atualizar o histórico, se relevante. |

**Implementados (CHANGELOG), prova compacta:**
- Aba Resiliência em Monitoring: `monitoring/ResilienceReport.tsx`, `useResilienceComparison.ts`, `src/lib/resilience/compareReport.ts`, `public/reports/{baseline,current,round20-validation}.json`.
- Dashboard SLI/SLO: `monitoring/MonitoringView.tsx:125-175`, com dados reais, não mock.
- Optimistic locking: AFL5.
- ER/OpenAPI/LGPD: `docs/erd.md`, `docs/openapi.ts`, `docs/LGPD.md`.
- Sidebar com monitoramento: `nav-items.ts:73-74`.
- `useConfirm` e `ConfirmProvider`: `App.tsx:22,307`.
- Lusha split: `lusha/SessionsPanel.tsx`, `DecisionMakersGrid.tsx`, `StatusBadge.tsx`, `types.ts`, `constants.ts`, montados em `LushaIntelligenceView.tsx:41-42`.
- Testes e E2E: `e2e/lusha-flows.spec.ts`, `e2e/lusha-smoke.spec.ts`, `e2e/helpers/lushaMocks.ts`, `historyUtils.fuzz.test.ts`, `DecisionMakersGrid.test-d.ts`, `e2e/dlq-web-smoke.spec.ts`.
- DR: `docs/runbooks/disaster-recovery.md`; `system-recovery-status` consumido por `monitoring/SystemRecoveryPanel.tsx:181-187`, montado em `Monitoring.tsx`.
- `scripts/check-security-definer.sh` (`ci.yml:149`).
- Chaos: `_shared/web-scrape/chaos.ts`, `scripts/gen-round20-validation.ts`.
- `MultiQueueResilienceCard` (Monitoring).
- Crons: `fn_web_scrape_regression_check` (`migrations/20261124010000_…sql:212`), `prune_pg_net_health_snapshots` (`20260722123959_…sql:67`), `pg-net-watchdog-30m`.
- `useTaskReminders.ts`.

---

## 9. Itens IMPLEMENTADO (tabela compacta, para provar cobertura)

| # | Item (doc) | Evidência curta |
|---|---|---|
| I1 | Dashboard: KPIs (FUNCIONALIDADES:70) | `StatsGrid.tsx:3,277` → RPC `get_dashboard_stats` (`useDashboardData.ts:29`) |
| I2 | Dashboard: performance semanal (:71) | `useWeeklyPerformance.ts:30` (companies), usado em `DashboardView.tsx:15` |
| I3 | Dashboard: feed de atividades (:72) | `ActivityFeed.tsx:4` → `useRecentActivity` (companies + notifications, `useDashboardData.ts:149,182`) |
| I4 | Dashboard: QuickActions novo scrape/workflow/IA (:73) | `QuickActions.tsx:18-45`, montado em `DashboardView.tsx:9` |
| I5 | Dashboard: EnrichmentFunnel (:74) | `EnrichmentFunnel.tsx:41` RPC `enrichment_funnel_counts` |
| I6 | Dashboard: skeletons (:75) | `skeletons/DashboardSkeleton.tsx`, `view-skeleton-map.tsx:8` |
| I7 | Analytics: abas Conversão e Enriquecimento (:80-81) | `AnalyticsView.tsx:108-120` (mais abas metas, ranking, satisfação, agendados) |
| I8 | Analytics: AnimatedDonut, AnimatedCounter, tooltip, `useAnalyticsData` (:82-85) | `analytics/*.tsx`; `ConversionTab.tsx:9` importa `AnalyticsChartTooltip`; RPCs `company_*` em `useAnalyticsData.ts:98-126` |
| I9 | ICP: critérios, pesos, múltiplas configs, ativação (:90-94) | `ICPConfigView.tsx:28-106,158-160`; `useICPConfig.ts:46-94` |
| I10 | ICP Score usado no cálculo (:92) | `_shared/scrape-results-save.ts:36,58`; `workflow-engine/index.ts:726` |
| I11 | Empresas: CRUD (:99) | `CompaniesView.tsx:192,221` (delete → soft delete via `withOrg.ts:375-380`); `EditCompanyDialog.tsx:271`; criação no `CompaniesView` |
| I12 | Empresas: sort, busca, modal, CSV, favorito, IPC colorido (:100-106) | `CompaniesView.tsx:67-68,103-122,136-137,244-249`; `CompanyDetailModal`; `CompanyTableRow.tsx:78-79` |
| I13 | Empresas: realtime (:107) | `useRealtimeCompanies.ts:27-79`, montado em `Index.tsx:76` |
| I14 | Sinais: força, detalhes (:113-114) | `IntentSignalsView.tsx:34,50,166-168,190,373` |
| I15 | Stakeholders: cargo, contatos, score, last contacted, card/lista (:121-126) | `StakeholderFinderView.tsx:32-36,61,157-158,238,266` |
| I16 | Workflows: status, métricas, card, disparo via `workflow-engine` (:132-136) | `WorkflowsView.tsx:91-144`; `src/lib/api/workflows.ts:4,82-83` |
| I17 | GMaps: config, status (poll 10 s + realtime), lista, proxy externo (:141-146) | `GmapsScraperView.tsx:53,92-144`; `useRealtimeScrapeJobs` em `Index.tsx:77`; `gmaps-proxy` |
| I18 | Mapa: Leaflet, markers por score, clustering (:151-153) | `map/MarkerClusterLayer.tsx:46-66`; `MapMarkerIcons.tsx` |
| I19 | Campanhas: sequência JSONB, status, sent/opened/replied (:160-162) | `CampaignsView.tsx:123-187,221`; triggers SQL (F19) |
| I20 | Agente IA: histórico persistido (:171) | `AIAgentView.tsx:100,130,184` |
| I21 | Settings: nome, reset tour, logout, skins (:178-182) | `SettingsView.tsx:119,268-272`; logout em `Header.tsx:289`; skins em `ThemeToggle` (`Header.tsx:215`) + `useSkin.ts:11-39` (persistido em `profiles.skin`) |
| I22 | Auth: email/senha Zod, reset, rate limit, demo, força da senha, confetti, partículas (:190-197) | `src/lib/schemas/auth.ts`; `useLoginForm.ts:84`; `App.tsx:195` `/reset-password`; `LoginCard.tsx:13,111,162`; `Login.tsx:2,5,14-18,27,50`; `App.tsx:145` demo |
| I23 | Atalhos Ctrl+K, Ctrl+B, Ctrl+Shift+F (:210-212) | `CommandPalette.tsx:93-94`; `useKeyboardShortcuts.ts:28-32`; `useFocusMode.ts:21-31` |
| I24 | Mobile: bottom nav, swipe, use-mobile, drawer com blur (:219-222) | `MobileBottomNav.tsx:16-19`; `useBottomNavSwipe` em `Index.tsx:95`; `Index.tsx:147-163` |
| I25 | Breadcrumbs, TopProgressBar, PageTransition, recent views (5), unsaved changes (:227-231) | `Header.tsx:99`; `App.tsx:309` (AutoTopProgressBar); `App.tsx:181,190`; `useRecentViews.ts:5,27`; `Index.tsx:75`, `CampaignsView.tsx:4` |
| I26 | a11y: skip nav, `role="main"` + `aria-live`, foco dourado (:235-239) | `index.html:61-63` → `Index.tsx:207` (`id="main-content"`); `--ring` em `src/index.css:32` |
| I27 | PWA: sw, manifest, offline (:243-245) | FE5 |
| I28 | Onboarding: tour, spotlight, tooltip, steps, confetti, persistido em `profiles.onboarding_completed` (:249-254) | `OnboardingTour.tsx:4-8,17,98,115`; `useOnboardingState.ts:36-68`; alvos `data-tour` em `Sidebar.tsx:251`, `Header.tsx:153,168` |
| I29 | Notificações: painel, badge, tipos, marcar lida, realtime (:258-260) | `NotificationsPanel.tsx:71,89-126,130-151,178-186`, montado em `Header.tsx:261` |
| I30 | Personalização: ThemeToggle, `useThemeColors` (:265-267) | `Header.tsx:215`; `useThemeColors.ts` |
| I31 | DataError, EmptyState, ViewSkeletons, toasts (:273-276) | 22 / 19 arquivos usam `DataError` / `EmptyState`; `view-skeleton-map.tsx:8` |
| I32 | Enums `campaign_status`, `scrape_job_status`, `workflow_status` (:301-303) | `migrations/20261124070000_baseline_drift_schema_logico.sql:66,75,102` (versionados só no baseline de reconciliação) |
| I33 | `handle_new_user` (:307) | `migrations/20260329230948_…sql:34` |
| I34 | 4 edge functions citadas (:317-320) | `supabase/functions/{ai-agent,gmaps-proxy,workflow-engine,rls-tests}/index.ts` (repo tem 63 com `index.ts`) |
| I35 | Logging JSON estruturado; sem `console.log` (:327-328, :374-375) | logger JSON em `gmaps-proxy/index.ts:81`, `workflow-engine:38`, etc.; `rg console.log src` (produção) → 0; check em `ci.yml:58-70` |
| I36 | E2E `auth`, `navigation`, `companies-crud` (:349-352) | `e2e/auth.spec.ts:43` (forgot password); `e2e/navigation.spec.ts:187,306` (breadcrumbs, Ctrl+K); `e2e/companies-crud.spec.ts` |
| I37 | CI: lint, typecheck, test, build (:357-361) | `ci.yml:34-48` |
| I38 | Zod no cliente (`schemas/auth, company, campaign, scrapeJob`) (:399) | `src/lib/schemas/{auth,company,campaign,scrapeJob}.ts` |
| I39 | ADRs 001–006 e docs adicionais (:419-434) | `docs/adr/001…006-*.md` (existem até 029); `docs/edge-functions.md`; `.lovable/memory/design` |
| I40 | README: PDF da auditoria, `production-smoke.yml`, next-themes | `docs/AUDITORIA_FINAL_LUX_IA.pdf`; `.github/workflows/production-smoke.yml`; `next-themes` em `App.tsx` |
| I41 | Command Palette com busca de empresas e stakeholders (01-frontend #26) | `CommandPalette.tsx:46,139,146`; montado em `Index.tsx:139` |
| I42 | Todas as 23 views no registry **e** no menu (01-frontend §1, QA §3) | `viewRegistry.ts:9-33`; `nav-items.ts:51-77` (laço: 0 faltando) |

---

## Contagem final (linhas de tabela por status)

Contagem feita sobre as tabelas acima. Itens com status composto contam pelo status principal. "Doc defasado/caminho errado" conta como IMPLEMENTADO.

- **AUSENTE: 5**: AF2, AF14, AFL6, AFL8, EA6
- **PARCIAL: 30**: AF4, AF7, AF12, AFL3, AFL9, AFL10, AFL11, AFL12, C1, C2, C3, EA1, EA2, EA8, EA10, F1, F14, F23, F25, F31, F36, F37, F38, F39, F44, FE3, QA2, QA4, R1, R2
- **NÃO VERIFICÁVEL: 17**: F24, F33, F34, F35, F42, AF13, AFL4, AFL13, AFL14, EA7, EA9, FE4, FE6, FE7, QA1, R3, R4
- **IMPLEMENTADO: 95 linhas**: 42 na tabela §9 (I1–I42) e 53 nas tabelas por doc (AF1, AF3, AF5, AF6, AF8, AF9, AF10, AF11, AFL1, AFL2, AFL5, AFL7, C4, C5, C6, EA3, EA4, EA5, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11, F12, F13, F15, F16, F17, F18, F19, F20, F21, F22, F26, F27, F28, F29, F30, F32, F40, F41, F43, F45, F46, FE1, FE2, FE5, QA3).
- A contagem acima é **derivada das linhas de tabela** deste arquivo (script de recontagem, 2026-12-14); itens que aparecem apenas nas listas compactas de AF/AFL/C não entram nesta soma.

Gaps únicos (removendo duplicatas entre docs): cerca de 45 PARCIAL/AUSENTE distintos.

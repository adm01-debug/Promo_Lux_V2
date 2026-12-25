# Onda 2: A tela mostra a verdade — E044 a E057

Objetivo da onda: o usuário confia no que vê e o botão faz o que promete. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E044 — Tirar da contagem do assistente de IA as automações na lixeira

- **Rastreio:** A-050
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E034, E040, E042, E043
- **Objetivo de negócio:** a resposta do assistente bate com a tela.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-050 (`12` §4.3): O contexto já é da organização e as empresas da lixeira ficam fora (consultas e get_sector_summary). Sobra a contagem de workflows, que inclui os excluídos.
- **Escopo — fazer:**
  1. Acrescentar .is('deleted_at', null) na linha 242 e um teste que exige o filtro nas tabelas com lixeira.
  2. Depois do deploy, perguntar quantas automações existem e comparar com a tela.
- **Escopo — NÃO fazer:** Não ampliar o contexto enviado ao provedor de IA nem mandar mais dado pessoal.
- **Arquivos/objetos esperados:** `supabase/functions/ai-agent/index.ts`.
- **Checklist de conclusão:**
  - [ ] grep -n 'from("workflows")' supabase/functions/ai-agent/index.ts → a linha contém deleted_at
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-050 → resolvido (E044)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E045 — Trocar tendências e selos inventados nos cartões do painel

- **Rastreio:** A-088
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E042, E043, E046, E047
- **Objetivo de negócio:** o painel só mostra crescimento quando há histórico.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-088 (`12` §4.5): A onda inventada saiu e a série vem do banco. Sobram três textos fixos: 'Em crescimento' aparece para qualquer conversão entre 0 e 15% (e com seta para baixo, porque trendUp só (…)
- **Escopo — fazer:**
  1. Trocar 'Em crescimento' por texto neutro (ex.: 'Abaixo de 15%') ou calcular a variação só quando houver série.
  2. Mostrar 'API Ativa' apenas se totalApiKeys + totalWebhooks > 0; senão 'Nenhuma integração'.
  3. Trocar '+N' por 'N em execução' sem seta.
  4. Cobrir os três casos em src/components/lux/__tests__/StatsGrid.test.tsx.
- **Escopo — NÃO fazer:** Não criar histórico diário de receita ou conversão nesta etapa.
- **Arquivos/objetos esperados:** `src/components/lux/StatsGrid.tsx`, `src/components/lux/__tests__/StatsGrid.test.tsx`, `src/hooks/useDashboardSparklines.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n '"Em crescimento"' src/components/lux/StatsGrid.tsx → 0 linhas
  - [ ] rg -n 'trend: "API Ativa"' src/components/lux/StatsGrid.tsx → 0 linhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-088 → resolvido (E045)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E046 — Mostrar erro, e não nada cadastrado, nos 12 blocos que escondem a falha

- **Rastreio:** A-096
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E042, E043, E045, E047
- **Objetivo de negócio:** o usuário não acha que perdeu dados quando a leitura falha.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-096 (`12` §4.5): Supressão, Negócios e Automações em tempo real foram corrigidos. Continuam sem tratar erro: Lixeira, Chaves de API, Webhooks, Metas, Ranking, Satisfação, Atividades e Automações (…)
- **Escopo — fazer:**
  1. Expor isError/refetch e usar DataError em Lixeira, Chaves, Webhooks e Auditoria de contas.
  2. Fazer o mesmo em Metas, Ranking, Satisfação e Motivos de perda.
  3. Fazer o mesmo em Atividades, Automações, Avaliações e Snapshots.
  4. Incluir cada bloco em src/components/lux/__tests__/ErroVersusVazio.test.tsx.
- **Escopo — NÃO fazer:** E118 e E124 do plano de design cobrem o Dashboard: não abrir PR duplicada.
- **Arquivos/objetos esperados:** `src/components/lux/__tests__/ErroVersusVazio.test.tsx`, `src/components/lux/EmailSuppressionsView.tsx`, `src/components/lux/DealsView.tsx`, `src/components/lux/automations/AutomationsRealtimeView.tsx`, `src/components/lux/RecycleBinView.tsx`.
- **Checklist de conclusão:**
  - [ ] Teste ErroVersusVazio: com a consulta rejeitada, os 12 blocos mostram 'Tentar novamente' e nenhum mostra o texto de vazio
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-096 → resolvido (E046)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E047 — Traduzir avisos em inglês e corrigir acentos quebrados

- **Rastreio:** A-109
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E042, E043, E045, E046
- **Objetivo de negócio:** o vendedor lê mensagens em português correto.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-109 (`12` §4.5): A tradução foi posta no aviso padrão (use-toast), mas 58 arquivos usam a outra biblioteca de aviso (sonner) e 33 chamadas dela repassam a mensagem crua do erro.
- **Escopo — fazer:**
  1. Criar src/lib/aviso.ts que envolve o sonner com traduzirErroTecnico e trocar os imports.
  2. Corrigir os textos quebrados do Oráculo e do hook useOracleV2.
  3. Corrigir os textos dos Sinais e da linha do tempo (E010 do plano de design) na mesma PR.
  4. Teste-guarda contra letra seguida de '?' e letra em textos de src/.
- **Escopo — NÃO fazer:** Não introduzir biblioteca de múltiplos idiomas.
- **Arquivos/objetos esperados:** `src/components/ui/sonner.tsx`, `src/hooks/use-toast.ts`, `src/hooks/useEmailSuppressions.ts`, `src/hooks/useScrapeQueue.ts`, `src/hooks/useWebScrape.ts`, `src/lib/aviso.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] rg -n 'from "sonner"' src --glob '!*test*' → só o wrapper e components/ui/sonner.tsx
  - [ ] rg -n 'neg\?cio|dom\?nio|Confer\?ncia|M\?dia|p\?gina' src → 0 linhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-109 → resolvido (E047)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E048 — Corrigir a leitura da fila no painel do Instagram

- **Rastreio:** I05-A3
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E049–E052
- **Objetivo de negócio:** o painel mostra a fila real, inclusive o que falhou.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-A3 (`05`): A função devolve `queue: {window_hours, by_status, total}`, mas a tela trata `queue` como uma lista de situações.
- **Escopo — fazer:**
  1. Em `InstagramEnqueuePanel.tsx`, tipar `queue` com by_status/total/window_hours e ler `queue.by_status`.
  2. Criar teste do painel com o retorno real da função (fila com 'queued' e 'dead').
- **Escopo — NÃO fazer:** Não mudar o formato da função; a limpeza dos contadores do Apify é a A-082.
- **Arquivos/objetos esperados:** `src/components/lux/monitoring/InstagramEnqueuePanel.tsx`, `supabase/functions/instagram-worker-health/index.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run src/components/lux/monitoring -> passa com o teste novo
  - [ ] rg -n 'by_status' src/components/lux/monitoring/InstagramEnqueuePanel.tsx -> >= 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-A3 → resolvido (E048)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E049 — Abrir o contato e a automação achados pelo Ctrl+K

- **Rastreio:** A-090
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E048, E050–E052
- **Objetivo de negócio:** a busca rápida leva direto ao item.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-090 (`12` §4.5): Busca no servidor, atalhos que abrem formulário, telas que faltavam e campo do topo estão prontos; a empresa abre.
- **Escopo — fazer:**
  1. Enviar pedirAcaoDeAtalho({view:'stakeholders',acao:'abrir',dados:{id}}) e tratar em StakeholderFinderView.tsx.
  2. Fazer o mesmo para workflows em WorkflowsView.tsx, expandindo o cartão.
  3. Remover os dois avisos e cobrir com teste em CommandPalette.
- **Escopo — NÃO fazer:** Não buscar em outras entidades (negócios, campanhas) nesta etapa.
- **Arquivos/objetos esperados:** `src/components/lux/StakeholderFinderView.tsx`, `src/components/lux/CommandPalette.tsx`, `src/components/lux/WorkflowsView.tsx`.
- **Checklist de conclusão:**
  - [ ] rg -n 'title: "(Stakeholder|Workflow)"' src/components/lux/CommandPalette.tsx → 0 linhas
  - [ ] Teste: selecionar um contato na paleta abre o cartão daquele id
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-090 → resolvido (E049)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E050 — Proteger as exportações de planilha contra fórmula embutida

- **Rastreio:** A-089
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E048, E049, E051, E052
- **Objetivo de negócio:** abrir a planilha exportada não executa fórmula vinda de fora.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-089 (`12` §4.5): O Monitoramento e o detalhe da execução foram corrigidos (todas as páginas, aspas e fórmula neutralizada).
- **Escopo — fazer:**
  1. Usar buildCsv/sanitizeCell de src/lib/csv.ts em CampaignMessagesDrawer, useAuditLogExport e sourceQualityReport.
  2. Criar supabase/functions/_shared/csv.ts com a mesma regra de src/lib/exportCSV.ts:8-18 e usar em gmaps-proxy e export-scrape-job.
  3. Teste-guarda que falha se surgir 'text/csv' em arquivo que não importa o helper.
- **Escopo — NÃO fazer:** Não mudar colunas nem separador dos arquivos atuais.
- **Arquivos/objetos esperados:** `src/lib/csv.ts`, `src/lib/exportCSV.ts`, `supabase/functions/gmaps-proxy/index.ts`, `supabase/functions/export-scrape-job/index.ts`.
- **Checklist de conclusão:**
  - [ ] Teste unitário: célula que começa com = sai precedida de apóstrofo nos 5 geradores; número -5 continua -5
  - [ ] rg -l 'text/csv' src supabase/functions --glob '!*test*' → todo arquivo listado importa o helper ou só recebe upload
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-089 → resolvido (E050)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E051 — Guardar a preferência de aviso do Oráculo na conta, não no navegador

- **Rastreio:** A-058
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E048–E050, E052
- **Objetivo de negócio:** a preferência acompanha o usuário em qualquer computador.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-058 (`12` §4.3): O banco e as funções já respeitam a preferência (quer_notificacao; os avisos 'system' ficam de fora de propósito).
- **Escopo — fazer:**
  1. Gravar as preferências da busca de decisores em profiles.notification_prefs (chave lusha_dm), lendo o localStorage uma vez para migrar.
  2. Teste do hook: grava, relê e migra o valor antigo.
- **Escopo — NÃO fazer:** Não permitir silenciar avisos 'system'.
- **Arquivos/objetos esperados:** `src/components/lux/LushaIntelligenceView.tsx`, `supabase/functions/_shared/notification-preferences.ts`.
- **Checklist de conclusão:**
  - [ ] grep -n 'lusha-dm:notif-prefs' src/components/lux/LushaIntelligenceView.tsx → só no trecho de migração
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-058 → resolvido (E051)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E052 — Desmarcar empresas enriquecidas sem dado e registrar as consultas de CNPJ

- **Rastreio:** A-113
- **Onda / ordem:** onda 2 · depois de E004 · paralelizável com E048–E051
- **Objetivo de negócio:** a contagem de empresas enriquecidas volta a ser real.
- **Tipo:** dado · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D18
- **Contexto mínimo:** A-113 (`12` §4.6): O botão em massa agora consulta o provedor e só marca quem voltou. Falta revisar o passado: nenhuma migration corrige empresas marcadas pelo botão antigo, e a tabela (…)
- **Escopo — fazer:**
  1. Se maior que 0 e aprovado: migration que desmarca só essas, com cópia dos ids na auditoria.
  2. Registrar em enrichment_provider_runs cada consulta de CNPJ feita pela tela.
- **Escopo — NÃO fazer:** Não reconsultar o provedor para todas as empresas (gasta crédito).
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/CompaniesView.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado e cópia do dado guardada fora do repositório
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Lista dos ids alterados guardada na auditoria antes da mudança
  - [ ] select count(*) from companies where enriched and deleted_at is null and coalesce(cnpj,'')='' and coalesce(email,'')='' and coalesce(phone,'')='' and employees is null → 0 depois da correção
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-113 → resolvido (E052)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** restaurar a cópia guardada antes; reverter a PR não devolve dado · **Se travar:** registrar aqui e parar (regra 11).

### E053 — Gravar a empresa do usuário no histórico de busca de decisores

- **Rastreio:** A-183
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E054–E056
- **Objetivo de negócio:** o histórico aparece para a equipe certa.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-183: detalhe só no item da auditoria (`12` §4.10); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Gravar organization_id: activeOrgId no insert e filtrar a leitura pela empresa ativa, com teste.
  2. Migration que preenche organization_id das linhas antigas quando o usuário tem uma só empresa.
  3. Pôr errata na linha 77 do 00-RESUMO.md.
- **Escopo — NÃO fazer:** Não mudar a cobrança nem a busca.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/LushaIntelligenceView.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from lusha_dm_search_history where organization_id is null -> 0
  - [ ] grep -n 'organization_id: activeOrgId' src/components/lux/LushaIntelligenceView.tsx -> 1 ou mais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-183 → resolvido (E053)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E054 — Trocar o logotipo que nunca carrega por iniciais da empresa

- **Rastreio:** I05-I15
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E053, E055, E056
- **Objetivo de negócio:** a ficha da empresa deixa de mostrar imagem quebrada.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-I15 (`05`): A ficha da empresa busca o logo em `logo.clearbit.com`, mas a política de conteúdo do site não libera esse endereço, então o navegador bloqueia e aparece sempre o ícone padrão.
- **Escopo — fazer:**
  1. Remover a chamada ao Clearbit em `CompanyDetailModal.tsx` e mostrar o ícone ou as iniciais da empresa.
  2. Ajustar os testes do modal.
- **Escopo — NÃO fazer:** Não liberar domínio novo na política nem contratar serviço de logo.
- **Arquivos/objetos esperados:** `src/components/lux/CompanyDetailModal.tsx`, `src/components/lux/__tests__/CompanyDetailModal.actions.test.tsx`, `vercel.json`, `index.html`.
- **Checklist de conclusão:**
  - [ ] rg -n 'clearbit' src -> 0
  - [ ] npx vitest run src/components/lux/__tests__/CompanyDetailModal.actions.test.tsx -> passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-I15 → resolvido (E054)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E055 — Provar a análise de ligação com uma ligação real e decidir o limite

- **Rastreio:** G02-I5
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E053, E054, E056
- **Objetivo de negócio:** o time sabe se pode contar com a transcrição.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-I5 (`02`): Ligação longa é recusada. Falta exercitar uma ligação real em produção e, se o limite atrapalhar, subir o áudio para o storage e processar em partes.
- **Escopo — fazer:**
  1. Verificação: enviar 1 ligação real curta em MP3 num negócio de teste e conferir transcrição e talk ratio.
  2. Se o time precisar de ligação longa: bucket privado + processamento em partes na conversation-intel, com limite por hora.
- **Escopo — NÃO fazer:** Não guardar áudio de cliente sem prazo de expurgo definido.
- **Arquivos/objetos esperados:** `supabase/functions/conversation-intel/index.ts`, `supabase/functions/_shared/conversation-intel-core.ts`, `src/lib/audio-ligacao.ts`.
- **Checklist de conclusão:**
  - [ ] Se ligação longa não for necessária: item fechado com o motivo; se for: a parte 2 vira PR própria com aprovação de custo
  - [ ] select count(*) from deal_activities where type='conversation_intel' and metadata ? 'audio' → maior ou igual a 1
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Inventário atualizado: G02-I5 → resolvido (E055)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E056 — Cadastrar a primeira meta e conferir ranking e previsão com venda real

- **Rastreio:** A-118
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E053–E055
- **Objetivo de negócio:** o ranking passa a refletir venda de verdade.
- **Tipo:** config · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D17
- **Contexto mínimo:** A-118 (`12` §4.6): O erro que impedia criar meta foi corrigido e está no banco. Falta o uso real: 0 metas em produção e 6 negócios.
- **Escopo — fazer:**
  1. Criar pela tela a meta que o dono informar.
  2. Fechar um negócio real e conferir soma, ranking e previsão contra a conta à mão.
  3. Registrar o resultado no documento da auditoria.
- **Escopo — NÃO fazer:** Não inserir negócio fictício em produção.
- **Arquivos/objetos esperados:** painel do serviço, sem arquivo.
- **Checklist de conclusão:**
  - [ ] select count(*) from sales_goals → 1 ou mais
  - [ ] Valor da tela = soma manual dos negócios ganhos do período
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-118 → resolvido (E056)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E057 — Verificar a onda 2 em produção: sino, cancelar busca, painel, planilha exportada e lixeira

- **Rastreio:** todos os IDs da onda 2: B06-E11, A-034, A-036, A-033, A-087, A-093, A-066, R08-21, A-074, A-050, A-088, A-096, A-109, I05-A3, A-090, A-089, A-058, A-113, A-183, I05-I15, G02-I5, A-118
- **Onda / ordem:** onda 2 · depois de E034–E056 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando o usuário confia no que vê e o botão faz o que promete.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E034–E056: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

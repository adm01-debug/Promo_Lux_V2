# Onda 2: A tela mostra a verdade — E034 a E043

Objetivo da onda: o usuário confia no que vê e o botão faz o que promete. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E034 & E035 & E037 & E045 & E046 & E047 & E048 & E049 & E050 & E051 & E053 & E054 & E056
  E035 --> E036
  E006 --> E038 & E040 & E044 & E055
  E038 --> E039
  E040 --> E041 & E042 & E043
  E004 --> E052
  subgraph fim [todas as etapas da onda]
    E057
  end
```

### E034 — Voltar a entregar no sino os avisos criados pelas automações

- **Rastreio:** B06-E11
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E038, E039, E041, E044
- **Objetivo de negócio:** o vendedor recebe o aviso que a automação dele mandou.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** B06-E11 (`06`): O motor de automações grava notificação com type='automation', mas a regra notifications_type_check só aceita system, signal, scrape, enrichment, discovery e task_due.
- **Escopo — fazer:**
  1. Migration que recria notifications_type_check incluindo 'automation'.
  2. Rótulo 'Automação' em typeLabels do NotificationsPanel.tsx.
  3. Guard em scripts/sql/check-auth-gates.sql ou teste que extrai os type gravados por funções e front e compara com o CHECK.
  4. Rodar em produção uma automação com passo Notificar e conferir o sino.
- **Escopo — NÃO fazer:** Não trocar o tipo para 'system': esconderia a origem e fugiria das preferências futuras.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/NotificationsPanel.tsx`, `scripts/sql/check-auth-gates.sql`, `supabase/functions/workflow-engine/index.ts`, `supabase/functions/workflow-engine/execucao.ts`, `supabase/functions/_shared/workflow-steps.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select pg_get_constraintdef(oid) like '%automation%' from pg_constraint where conname='notifications_type_check' → true
  - [ ] select count(*) from public.notifications where type='automation' → ≥ 1 depois da execução de prova
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: B06-E11 → resolvido (E034)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E035 — Ligar a transmissão ao vivo de notificações, negócios e automações

- **Rastreio:** A-034, A-036
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E038–E041
- **Objetivo de negócio:** a tela atualiza sozinha, sem precisar recarregar.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-034 (`12` §4.2): A publicação supabase_realtime tem só 6 tabelas; faltam as 5 que a tela assina: notifications, workflows, deals, automation_steps e scrape_results. · A-036 (`12` §4.2): (1) lss_select, lss_update e lss_delete: em produção exigem dono do registro ou admin; o repositório recria com regra mais aberta (qualquer membro da organização padrão).
- **Escopo — fazer:**
  1. (A-034) Migration idempotente com ALTER PUBLICATION supabase_realtime ADD TABLE para notifications, workflows, deals, automation_steps e scrape_results (só se ainda não estiverem).
  2. (A-034) Teste em src que compara as tabelas usadas em postgres_changes com uma lista única das publicadas.
  3. (A-034) Verificar no app: inserir notificação de teste e ver o painel atualizar sem recarregar; conferir com 2 usuários que cada um só recebe o que a regra por linha permite.
  4. (A-034) Atualizar docs/adr/004-private-realtime-channels.md com a lista final.
  5. (A-036) Igualar replica identity e publicação junto com A-034, declarando o estado final desejado.
- **Escopo — NÃO fazer:** Não publicar audit_logs, public_api_event_stream, tabelas de credencial nem de telemetria; não ligar REPLICA IDENTITY FULL em scrape_results (volume); Não editar migration já aplicada; não afrouxar a regra que está em produção.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-schema-replay-drift.sh`, `src/components/lux/NotificationsPanel.tsx`, `src/hooks/useDashboardData.ts`, `src/hooks/useRealtimeJobDetails.ts`, `src/components/lux/ScrapeResultsView.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `pg_publication_tables` lista as tabelas da migration
  - [ ] select count(*) from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename in ('notifications','workflows','deals','automation_steps','scrape_results') → 5
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-034 → resolvido (E035)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E036 — Igualar as regras da Lusha e o índice manual entre produção e migrations

- **Rastreio:** A-036
- **Onda / ordem:** onda 2 · depois de E035 · paralelizável com E038–E041
- **Objetivo de negócio:** recriar o banco pelas migrations dá o mesmo resultado que a produção.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-036 (`12` §4.2): (1) lss_select, lss_update e lss_delete: em produção exigem dono do registro ou admin; o repositório recria com regra mais aberta (qualquer membro da organização padrão).
- **Escopo — fazer:**
  1. Migration que recria lss_select/lss_update/lss_delete com a expressão que está em produção (user_id = auth.uid() ou admin da organização).
  2. Na mesma migration, CREATE INDEX IF NOT EXISTS idx_qa_ingest_tokens_created_by.
  3. Tirar as linhas igualadas de scripts/schema-drift-baseline.txt.
  4. Estender scripts/check-schema-replay-drift.sh para comparar pg_publication_tables e relreplident.
- **Escopo — NÃO fazer:** Não editar migration já aplicada; não afrouxar a regra que está em produção.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-schema-replay-drift.sh`, `scripts/schema-drift-baseline.txt`, `supabase/migrations/20260715164000_search_sessions_redeclara.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] bash scripts/check-schema-replay-drift.sh com STRICT=1 → sai 0 sem as linhas lss_* na baseline
  - [ ] select polname, pg_get_expr(polqual,polrelid) from pg_policy where polrelid='public.lusha_search_sessions'::regclass → igual no replay e em produção
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-036 → resolvido (E036)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E037 — Parar o alarme falso de rotina parada

- **Rastreio:** A-033
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E038–E041
- **Objetivo de negócio:** aviso de rotina parada volta a significar problema.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-033 (`12` §4.2): verificar_crons_parados usa limite de 120 min para todo job sem linha em cron_job_esperado, e só 2 jobs foram cadastrados.
- **Escopo — fazer:**
  1. Migration que cadastra em cron_job_esperado os 25 jobs sem intervalo (1440 min diários, 360 os de 6 h, 10080 o semanal, 44640 o mensal), com ON CONFLICT DO UPDATE.
  2. Na mesma migration, fazer verificar_crons_parados ignorar job sem cadastro quando o schedule tem hora fixa e registrar esse job como 'sem intervalo cadastrado'.
  3. Guard em scripts/sql/check-auth-gates.sql: job de cron com hora fixa sem linha em cron_job_esperado reprova.
  4. Conferir em produção por 24 h que nenhum aviso cron_parado nasce para job que rodou.
- **Escopo — NÃO fazer:** Não mexer nos horários dos jobs nem desligar o vigia; não mover a agregação de job_run_details para dentro do laço.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/sql/check-auth-gates.sql`, `supabase/migrations/20261130100000_alerta_cron_parado.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select j.jobname from cron.job j left join public.cron_job_esperado e using(jobname) where split_part(j.schedule,' ',2)<>'*' and j.schedule not like '%second%' and e.jobname is null → 0 linhas
  - [ ] select count(*) from public.notifications where metadata->>'kind'='cron_parado' and created_at>now()-interval '24 hours' → 0 com os jobs saudáveis
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-033 → resolvido (E037)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E038 — Fazer a raspagem cancelada ficar cancelada e o reenvio reenviar

- **Rastreio:** A-087, A-093
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E034–E037
- **Objetivo de negócio:** busca cancelada não volta a gastar nem a gravar resultado.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-087 (`12` §4.5): Exportar e Cancelar ganharam ação, mas o Cancelar do Monitoramento e do detalhe grava apenas status no banco, sem chamar gmaps-proxy?action=cancel, então a busca segue rodando no (…) · A-093 (`12` §4.5): A tela do Google Maps agora cancela sem apagar, mas a sincronização por minuto não respeita o cancelamento: se o fornecedor ainda lista a busca com outro estado (cancelamento (…)
- **Escopo — fazer:**
  1. (A-087) Fazer 'Tentar Novamente' reenfileirar de verdade: ação retry no gmaps-proxy que limpe external_id e chame enqueue_scrape_task, validando organização e papel.
  2. (A-093) Nos dois pontos do gmaps-proxy, não sobrescrever job local em cancelled, seguindo a máquina de estados de _shared/domain/scrape-job-machine.ts.
  3. (A-093) Quando o local está cancelled e o fornecedor ainda roda, repetir o DELETE externo na sincronização.
  4. (A-093) Teste: job cancelled + fornecedor 'ok' → continua cancelled e sincronizaResultadosDoJob não é chamado.
- **Escopo — NÃO fazer:** Não refazer a tela; não reprocessar jobs antigos em lote; Não apagar o histórico de buscas nem mudar o enum.
- **Arquivos/objetos esperados:** `src/pages/Monitoring.tsx`, `src/components/lux/monitoring/JobDetailsSheet.tsx`, `supabase/functions/_shared/domain/scrape-job-machine.ts`, `supabase/functions/gmaps-proxy/index.ts`.
- **Checklist de conclusão:**
  - [ ] Teste: ação retry cria linha em `scrape_queue` → passa
  - [ ] Teste novo do gmaps-proxy verde
  - [ ] select count(*) from audit_logs where table_name='scrape_jobs' and old_data->>'status'='cancelled' and new_data->>'status' in ('working','running','completed') and created_at > '<data do deploy>' → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-093 → resolvido (E038)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E039 — Ligar os botões de cancelar e tentar de novo à busca real

- **Rastreio:** A-087
- **Onda / ordem:** onda 2 · depois de E038 · paralelizável com E034–E037
- **Objetivo de negócio:** o botão da tela passa a mandar na execução.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-087 (`12` §4.5): Exportar e Cancelar ganharam ação, mas o Cancelar do Monitoramento e do detalhe grava apenas status no banco, sem chamar gmaps-proxy?action=cancel, então a busca segue rodando no (…)
- **Escopo — fazer:**
  1. Em Monitoring.tsx e JobDetailsSheet.tsx, chamar gmapsApi.cancelJob(id) quando source='gmaps' e external_id existir; manter o update direto para as demais fontes.
  2. Esconder o botão para as fontes sem reenfileiramento.
  3. Testes: cancelar chama action=cancel; retry cria linha em scrape_queue.
- **Escopo — NÃO fazer:** Não refazer a tela; não reprocessar jobs antigos em lote.
- **Arquivos/objetos esperados:** `src/pages/Monitoring.tsx`, `src/components/lux/monitoring/JobDetailsSheet.tsx`, `src/lib/api/gmaps.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'cancelJob' src/pages/Monitoring.tsx src/components/lux/monitoring/JobDetailsSheet.tsx → pelo menos 1 ocorrência em cada
  - [ ] Após clicar em Tentar Novamente num job de teste: select count(*) from scrape_queue where scrape_job_id = '<id>' and status in ('queued','processing') → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-087 → resolvido (E039)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E040 — Fazer o motor de automação executar os passos que o editor grava

- **Rastreio:** A-066
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E035–E037, E044
- **Objetivo de negócio:** a automação faz exatamente o que foi desenhado.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-066 (`12` §4.4): O editor já não diz 'não executa' e as ações rodam. Restam 4 defeitos: (1) fluxo só com ações (ex.: 'Enviar Email' + 'Aguardar') não declara fase, e sem fase o motor roda coleta (…)
- **Escopo — fazer:**
  1. Em `_shared/workflow-phases.ts`, só rodar todas as fases quando não houver passo declarado nenhum ou quando o fluxo for do formato antigo (source/enrich/filter); fluxo só com ações não roda fase. Atualizar `workflow-phases.test.ts`.
  2. Em `_shared/workflow-steps.ts`, tratar 'source' como coleta e 'action' (Salvar no Banco) como etapa interna do motor, sem a mensagem de tipo desconhecido; cobrir em `workflow-steps.test.ts`.
  3. Resolver `has_contact` em `avaliarCondicao` (e-mail ou telefone preenchido), com teste do modelo t2.
  4. Conferir os `steps` dos 4 fluxos de produção antes do deploy.
- **Escopo — NÃO fazer:** Não redesenhar o editor nem reescrever os fluxos salvos em produção.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/workflow-phases.ts`, `supabase/functions/_shared/__tests__/workflow-phases.test.ts`, `supabase/functions/_shared/__tests__/workflow-steps.test.ts`, `src/components/lux/WorkflowsView.tsx`, `src/components/lux/workflows/WorkflowCard.tsx`.
- **Checklist de conclusão:**
  - [ ] `npx vitest run supabase/functions/_shared/__tests__/workflow-phases.test.ts` → passa
  - [ ] Passos dos 4 fluxos de produção conferidos e anexados antes do deploy
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-066
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E041 — Alinhar os tipos de passo da tela de automações aos do motor

- **Rastreio:** A-066
- **Onda / ordem:** onda 2 · depois de E040 · paralelizável com E034–E037
- **Objetivo de negócio:** modelo de automação novo não nasce com passo que o motor ignora.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-066 (`12` §4.4): O editor já não diz 'não executa' e as ações rodam. Restam 4 defeitos: (1) fluxo só com ações (ex.: 'Enviar Email' + 'Aguardar') não declara fase, e sem fase o motor roda coleta (…)
- **Escopo — fazer:**
  1. Trocar os passos de `WorkflowsView.tsx` e `WorkflowCard.tsx` para os tipos do editor ('scrape') e remover o passo 'action'.
  2. Corrigir o comentário de `workflow-templates.ts` e acrescentar um modelo de cadência com e-mail, espera e condição.
- **Escopo — NÃO fazer:** Não redesenhar o editor nem reescrever os fluxos salvos em produção.
- **Arquivos/objetos esperados:** `src/components/lux/WorkflowsView.tsx`, `src/components/lux/workflows/WorkflowCard.tsx`, `supabase/functions/_shared/__tests__/workflow-phases.test.ts`, `supabase/functions/_shared/__tests__/workflow-steps.test.ts`, `src/components/automation/workflow-templates.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run supabase/functions/_shared/__tests__/workflow-phases.test.ts supabase/functions/_shared/__tests__/workflow-steps.test.ts -> passa, com caso [{type:'email'}] => scrape desligado
  - [ ] rg -n 'type: "source"|type: "action"' src/components/lux/WorkflowsView.tsx src/components/lux/workflows/WorkflowCard.tsx -> 0
  - [ ] select id, steps from workflows -> nenhum fluxo muda de comportamento sem aviso
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-066 → resolvido (E041)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E042 — Fazer o passo de webhook das automações achar o destino cadastrado

- **Rastreio:** R08-21
- **Onda / ordem:** onda 2 · depois de E040 · paralelizável com E044–E047
- **Objetivo de negócio:** a automação avisa o sistema externo em vez de falhar calada.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** R08-21 (`08`): entregarWebhook guarda em 'destino' o veredito do guarda ({ safe, reason }) e filtra a tabela webhooks por destino.toString(), que vira '[object Object]'.
- **Escopo — fazer:**
  1. Usar acao.url no filtro e recusar quando destino.safe for falso, com o motivo na mensagem.
  2. Teste que execute o entregarWebhook real com cliente simulado: URL cadastrada enfileira, não cadastrada recusa, insegura recusa.
  3. Rodar uma automação de teste com passo webhook depois do deploy.
- **Escopo — NÃO fazer:** Não mudar o entregador (webhook-dispatcher) nem aceitar URL fora do cadastro.
- **Arquivos/objetos esperados:** `supabase/functions/workflow-engine/execucao.ts`, `supabase/functions/_shared/ssrf-guard.ts`, `supabase/functions/_shared/__tests__/workflow-steps.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'destino.toString' supabase/functions → 0
  - [ ] Automação com webhook cadastrado → 1 linha nova em webhook_deliveries com event='workflow.step'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: R08-21 → resolvido (E042)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E043 — Parar de enviar coordenada 0,0 nas buscas de automação

- **Rastreio:** A-074
- **Onda / ordem:** onda 2 · depois de E040 · paralelizável com E044–E047
- **Objetivo de negócio:** a busca traz empresas da cidade pedida.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-074 (`12` §4.4): A cidade entra no texto da busca, mas o motor continua mandando lat/lon '0' fixos em dois pontos, e o tradutor do provedor Omkar aceita 0,0 como coordenada válida ('0,0', no Golfo (…)
- **Escopo — fazer:**
  1. Em `omkar-gmaps-config.ts`, `toCoordinates` devolve '' quando lat e lon são 0; caso novo em `omkar-gmaps-config.test.ts`.
  2. Em `workflow-engine/execucao.ts`, resolver `config.location` pelo geocodificador do servidor (extrair `geocodificar` de `gmaps-proxy/index.ts` para `_shared/`) e usar a coordenada; sem resultado, seguir só com o texto.
  3. Rodar uma automação de 1 palavra-chave com cidade definida e conferir a cidade das empresas trazidas.
- **Escopo — NÃO fazer:** Não trocar o provedor de raspagem nem mudar o raio padrão.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/omkar-gmaps-config.ts`, `supabase/functions/_shared/__tests__/omkar-gmaps-config.test.ts`, `supabase/functions/workflow-engine/execucao.ts`, `supabase/functions/gmaps-proxy/index.ts`, `supabase/functions/workflow-engine/index.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run supabase/functions/_shared/__tests__/omkar-gmaps-config.test.ts -> passa com caso lat='0', lon='0' => coordinates ''
  - [ ] rg -n 'lat: "0"' supabase/functions/workflow-engine/execucao.ts -> 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-074 → resolvido (E043)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

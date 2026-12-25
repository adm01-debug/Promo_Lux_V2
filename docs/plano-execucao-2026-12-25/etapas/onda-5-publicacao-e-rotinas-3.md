# Onda 5: Publicação, rotinas e credenciais — E132 a E138

Objetivo da onda: o que entra na main é barrado se quebrar, a senha do banco fica restrita e rotina parada avisa alguém. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E132 — Atribuir cada falha à rotina certa e avisar em todos os casos

- **Rastreio:** A-148, A-144
- **Onda / ordem:** onda 5 · depois de E131 · paralelizável com E119, E123–E125
- **Objetivo de negócio:** o aviso de rotina com erro aponta a rotina que falhou.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-148 (`12` §4.8): A resposta é ligada à rotina que começou no horário mais próximo (−10 s/+2 s), incluindo rotinas sem chamada externa. · A-144 (`12` §4.8): A taxa já é mensurável (painel de rotinas, 7 dias). Falta no aviso: (1) só considera resposta ≥500 ou tempo esgotado, então 401/404 e falha de conexão não avisam ninguém.
- **Escopo — fazer:**
  1. (A-148) Migration: gravar o número do pedido devolvido por net.http_post junto do nome da rotina (na função chamar_edge do A-141) e ligar pelo número.
  2. (A-148) Enquanto houver job antigo, restringir a junção aos jobs cujo comando contém net.http_.
  3. (A-144) Migration: no aviso, contar status nulo ou ≥400, e incluir rotina SQL com a última execução `failed`.
  4. (A-144) Migration: enviar para os administradores da plataforma quando nenhuma empresa tiver o alerta ligado.
  5. (A-144) Cobrir em scripts/sql/ com um 404, um tempo esgotado e uma rotina failed.
- **Escopo — NÃO fazer:** Não reescrever a junção por linha (custava ~26 s por execução); Não criar canal externo aqui (é o A-053).
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/monitoring/RotinasHttpPanel.tsx`, `src/hooks/useRotinasHttp.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select * from public.cron_http_resumo(168) where falhas>0 → lista registrada com causa
  - [ ] Teste SQL no banco local: inserir resposta 404 no arquivo e rodar a função → 1 notificação cron_http_error
  - [ ] select count(*) from public.cron_http_archive a join cron.job j using (jobid) where j.command !~ 'net\.http_' and a.response_created > now()-interval '1 hour' → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-144, A-148 → resolvido (E132)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E133 — Chamar as funções de fila só quando houver trabalho

- **Rastreio:** A-147, G02-H10, G02-G9
- **Onda / ordem:** onda 5 · depois de E131 · paralelizável com E123–E126
- **Objetivo de negócio:** menos chamadas inúteis por dia, com o mesmo tempo de resposta.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D31
- **Contexto mínimo:** A-147 (`12` §4.8): Rotinas agendadas varrem filas vazias sem parar · G02-H10 (`02`): Envio da trilha de auditoria para sistema externo pronto e (…) · G02-G9 (`02`): WhatsApp Business e SMS prontos e nunca ligados
- **Escopo — fazer:**
  1. (A-147) Migration: reagendar 177, 189, 190, 172 e 176 com condição de existir trabalho (fila pronta, entrega pendente, campanha ativa com destinatário, conta de e-mail conectada).
  2. (A-147) Medir chamadas por dia antes e depois em cron_http_archive.
  3. (G02-H10) Migration: condicionar audit-stream-runner-5min à existência de linha ativa em audit_log_streams.
  4. (G02-G9) Dono decide usar ou não.
  5. (G02-G9) Se não: migration que faz a rotina só chamar a edge quando houver canal ativo (mesmo padrão de calendar-sync-30min).
  6. (G02-G9) Se sim: criar o segredo e cadastrar 1 canal de teste.
- **Escopo — NÃO fazer:** Não aumentar intervalos nem remover jobs; fazer junto do A-141 para mexer no cron uma vez só; Não enviar trilha de auditoria a terceiro sem contrato; Não guardar credencial de canal fora do cofre.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/settings/AuditLogStreamPanel.tsx`, `supabase/functions/message-send/index.ts`, `supabase/migrations/20261214210000_mensageria_multicanal_g9.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Com 0 canais: comando do cron message-dispatch-5min contém 'message_channels' → verdadeiro
  - [ ] Comando do cron audit-stream-runner-5min contém 'audit_log_streams' → verdadeiro
  - [ ] select count(*) from public.cron_http_archive where jobname='web-scrape-worker-30s' and response_created > now()-interval '1 hour' → 0 com fila vazia
  - [ ] Enfileirar 1 tarefa de teste → processada em até 1 minuto
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-G9, G02-H10, A-147 → resolvido (E133)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E134 — Agendar o monitor de saúde sem consulta paga

- **Rastreio:** A-146
- **Onda / ordem:** onda 5 · depois de E131 · paralelizável com E124–E127
- **Objetivo de negócio:** queda de um serviço é percebida em até 30 minutos.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D31
- **Contexto mínimo:** A-146 (`12` §4.8): A função existe e só grava quando chamada com credencial de serviço. Há 15 registros, mas nenhum agendamento e nenhuma tela que os leia.
- **Escopo — fazer:**
  1. Trocar em health/index.ts a busca real no Places por verificação de chave configurada, ou sondar 1x por dia.
  2. Migration: cron health-30min (pela função do A-141) e aviso quando houver 2 leituras seguidas `degraded`.
  3. Mostrar a última leitura no painel de Monitoramento.
- **Escopo — NÃO fazer:** Não expor o diagnóstico completo para visitante.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/health/index.ts`, `src/lib/rlsRegistry.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from public.health_checks where created_at > now() - interval '2 hours' → ≥3
  - [ ] cron.md do retrato → linha health-30min ativa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-146 → resolvido (E134)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E135 — Enviar alerta de operação pelo celular do administrador

- **Rastreio:** A-053, G02-G11
- **Onda / ordem:** onda 5 · depois de E134 · paralelizável com E125–E128
- **Objetivo de negócio:** o administrador sabe da parada sem estar com o sistema aberto.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D32
- **Contexto mínimo:** A-053 (`12` §4.3): sla-alerts, dlq-alerts, reaper-alerts, pg-net-watchdog e as rotinas do banco gravam só em notifications. · G02-G11 (`02`): Confirmar se VITE_VAPID_PUBLIC_KEY está no projeto da Vercel e testar um push real. Nenhum aparelho inscrito até hoje. App iOS/Android nativo não existe.
- **Escopo — fazer:**
  1. (A-053) Módulo _shared/aviso-operacional.ts: grava no sino e chama avisarPorWebPush para admins, com tolerância a falha.
  2. (A-053) Trocar o insert direto nas 4 funções de alerta pelo módulo, com teste.
  3. (A-053) Se o dono escolher canal externo: destino em segredo de função (ALERTA_WEBHOOK_URL) e envio só de severidade crítica.
  4. (A-053) Atualizar docs/runbooks/INCIDENTE.md.
  5. (G02-G11) Inscrever 1 aparelho e disparar 1 aviso de teste.
  6. (G02-G11) Documentar a variável em docs/agentes/servicos-externos.md.
- **Escopo — NÃO fazer:** Não mandar dado de cliente na mensagem externa; não colocar URL de webhook no repositório; Nunca colocar a chave privada VAPID em variável com prefixo VITE_.
- **Arquivos/objetos esperados:** `supabase/functions/sla-alerts/index.ts`, `supabase/functions/dlq-alerts/index.ts`, `supabase/functions/reaper-alerts/index.ts`, `supabase/functions/pg-net-watchdog/index.ts`, `src/lib/push-notifications.ts`, `_shared/aviso-operacional.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] grep -L 'aviso-operacional' supabase/functions/{sla-alerts,dlq-alerts,reaper-alerts,pg-net-watchdog}/index.ts → vazio
  - [ ] forçar um alerta em homologação → push recebido em navegador inscrito
  - [ ] select count(*) from push_subscriptions → maior ou igual a 1
  - [ ] rg -n VITE_VAPID_PUBLIC_KEY docs/agentes → ao menos 1 linha
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-053, G02-G11 → resolvido (E135)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E136 — Colocar um monitor externo olhando o site e a função de saúde

- **Rastreio:** F01-AF7
- **Onda / ordem:** onda 5 · depois de E134 · paralelizável com E126–E128, E137
- **Objetivo de negócio:** o aviso chega mesmo se o sistema inteiro cair.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D32
- **Contexto mínimo:** F01-AF7 (`01`): Existe a página pública /status dentro do próprio aplicativo; a página externa prometida nas melhorias rápidas não existe.
- **Escopo — fazer:**
  1. Após a decisão: configurar o monitor externo no site e na função de saúde.
  2. Registrar o endereço em docs/runbooks.
- **Escopo — NÃO fazer:** Não construir serviço próprio de monitoramento.
- **Arquivos/objetos esperados:** `src/App.tsx`, `src/pages/StatusPage.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Derrubar um alvo de teste gera aviso em até 5 minutos
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: F01-AF7 → resolvido (E136)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E137 — Ensaiar a recuperação do banco e escrever como remontar o ambiente

- **Rastreio:** A-138, A-142
- **Onda / ordem:** onda 5 · depois de E131 · paralelizável com E127, E128, E136
- **Objetivo de negócio:** o dono sabe em quanto tempo volta e quanto dado perde.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D33
- **Contexto mínimo:** A-138 (`12` §4.8): O roteiro ganhou medição do arquivamento do banco (sem falhas). Falta confirmar no painel a janela de restauração contratada e fazer 1 restauração real em projeto separado, com (…) · A-142 (`12` §4.8): Não existe documento de topologia nem infraestrutura como código. Falta um roteiro único: Vercel, Supabase, GitHub, provedores externos, nomes dos segredos (sem valores) e ordem (…)
- **Escopo — fazer:**
  1. (A-138) Dono: ler Settings → Backups no painel e informar janela e frequência.
  2. (A-138) Restaurar a cópia mais recente em projeto temporário, com crons desligados, e cronometrar.
  3. (A-138) Comparar contagem de companies, deals, audit_logs e nº de migrations com o retrato.
  4. (A-138) Registrar data, tempo e perda no runbook, trocar o checklist simulado e apagar o projeto temporário.
  5. (A-142) Escrever docs/runbooks/topologia.md com mapa de serviços, contas/donos, segredos por nome e onde vivem, crons e domínios.
  6. (A-142) Gerar a lista de segredos usados a partir de Deno.env.get e das secrets.* dos workflows.
  7. (A-142) Validar o roteiro no ensaio de recuperação (A-138).
- **Escopo — NÃO fazer:** Nunca restaurar por cima da produção; não deixar o projeto restaurado chamando as funções de produção (A-141); Nunca escrever valor de segredo no documento; o repositório é público.
- **Arquivos/objetos esperados:** `docs/runbooks/disaster-recovery.md`, `docs/runbooks/topologia.md` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] No projeto restaurado: select count(*) from supabase_migrations.schema_migrations → igual ao retrato do horário restaurado
  - [ ] grep -n 'Ensaio real' docs/runbooks/disaster-recovery.md → data, RTO e RPO medidos
  - [ ] test -f docs/runbooks/topologia.md → existe
  - [ ] Todo nome em `rg -oN 'Deno.env.get\("([A-Z_]+)' -r '$1' supabase/functions | sort -u` aparece no documento
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Inventário atualizado: A-138, A-142 → resolvido (E137)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E138 — Verificar a onda 5 em produção: PR de teste barrada, rotina com falha avisada e credencial restrita

- **Rastreio:** todos os IDs da onda 5: A-121, I07-82, Q04-286, A-140, A-135, D12-S81-A135, A-149, A-145, A-139, A-130, A-123, A-122, A-136, A-143, A-150, A-152, A-080, A-141, A-148, A-144, A-147, G02-H10, G02-G9, A-146, A-053, G02-G11, F01-AF7, A-138, A-142
- **Onda / ordem:** onda 5 · depois de E115–E137 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando o que entra na main é barrado se quebrar, a senha do banco fica restrita e rotina parada avisa alguém.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E115–E137: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

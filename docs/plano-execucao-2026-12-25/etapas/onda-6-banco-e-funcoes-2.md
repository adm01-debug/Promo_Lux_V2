# Onda 6: Banco e funções do servidor — E149 a E159

Objetivo da onda: o banco recusa dado errado, responde mais rápido e o erro diz o que aconteceu. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E149 — Separar o tráfego de teste do uso real da API

- **Rastreio:** A-057
- **Onda / ordem:** onda 6 · depois de E020 · paralelizável com E155–E157
- **Objetivo de negócio:** o consumo mostrado é só de cliente.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-057 (`12` §4.3): Os jobs public-api-smoke-15min (7 chamadas) e public-api-warmup-15min (1) somam 32 chamadas por hora, 768 por dia, e entram em api_latency_stats, api_latency_trend e na cota por (…)
- **Escopo — fazer:**
  1. Migration: api_keys.interna boolean not null default false, marcar a chave do smoke e gravar a marca em api_request_logs.
  2. api_latency_stats e api_latency_trend passam a ter parâmetro para incluir ou não o tráfego interno, com padrão 'só clientes'.
  3. authenticate_api_key deixa de somar chave interna na cota da organização.
  4. ApiLatencyPanel.tsx mostra o total de clientes e, à parte, o de teste.
- **Escopo — NÃO fazer:** Não tirar o smoke de capture_api_latency_snapshots nem dos alertas: ele é a sonda que detecta a API fora do ar.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/monitoring/ApiLatencyPanel.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from public.api_keys where interna → 1
  - [ ] painel com 'só clientes' em hora sem uso real → 0 requisições
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-057 → resolvido (E149)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E150 — Criar o leitor único de dados recebidos e aplicar na entrada externa

- **Rastreio:** A-023, F01-F36
- **Onda / ordem:** onda 6 · depois de E130 · paralelizável com E140–E143
- **Objetivo de negócio:** dado malformado é recusado com o campo certo, sem erro interno.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-023 (`12` §4.1): CORS resolvido: nenhuma edge usa a origem coringa, exceto public-api (por desenho). Resta validação: 32 das 79 edges leem req.json() sem zod. · F01-F36 (`01`): O plano prometia validação com Zod em todas as funções. Hoje cerca de 32 funções leem o corpo da requisição sem Zod nem esquema compartilhado; parte valida à mão.
- **Escopo — fazer:**
  1. (A-023) Criar _shared/corpo.ts (lerCorpo com esquema zod → 400 com campo).
  2. (A-023) Migrar as 11 sem checagem, em 2 PRs.
  3. (F01-F36) Esquemas Zod para public-api, scim e extension-ingest (entrada externa).
- **Escopo — NÃO fazer:** Não mudar contrato de resposta de sucesso; public-api continua com CORS aberto; Não mudar contrato de resposta da API pública.
- **Arquivos/objetos esperados:** `supabase/functions/public-api/index.ts`, `supabase/functions/extension-ingest/index.ts`, `supabase/functions/_shared/cors.ts`, `supabase/functions/_shared/__tests__/cors-origem-guarda.test.ts`, `_shared/corpo.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] POST com corpo `[]` em cada função migrada → 400
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-023, F01-F36
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E151 — Validar os dados das funções pagas, de IA, campanha e agenda e barrar novas sem isso

- **Rastreio:** A-023, F01-F36
- **Onda / ordem:** onda 6 · depois de E150 · paralelizável com E140–E143
- **Objetivo de negócio:** pedido errado não gasta crédito nem dispara envio.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-023 (`12` §4.1): CORS resolvido: nenhuma edge usa a origem coringa, exceto public-api (por desenho). Resta validação: 32 das 79 edges leem req.json() sem zod. · F01-F36 (`01`): O plano prometia validação com Zod em todas as funções. Hoje cerca de 32 funções leem o corpo da requisição sem Zod nem esquema compartilhado; parte valida à mão.
- **Escopo — fazer:**
  1. (A-023) Migrar as que gastam crédito ou enviam: lusha-decision-makers, campaign-dispatch, public-api.
  2. (A-023) Guarda de teste com lista das que ainda faltam, que só pode diminuir.
  3. (F01-F36) Esquemas para as funções pagas ou de IA: lusha-decision-makers, lead-score-ai, conversation-intel, technographics-detect.
  4. (F01-F36) Esquemas para campanha e agenda: campaign-enqueue-recipients, calendar-sync.
  5. (F01-F36) Teste-guarda com lista de exceção para as rotinas internas.
- **Escopo — NÃO fazer:** Não mudar contrato de resposta de sucesso; public-api continua com CORS aberto; Não mudar contrato de resposta da API pública.
- **Arquivos/objetos esperados:** `supabase/functions/lusha-decision-makers/index.ts`, `supabase/functions/campaign-dispatch/index.ts`, `supabase/functions/public-api/index.ts`, `supabase/functions/lead-score-ai/index.ts`, `supabase/functions/conversation-intel/index.ts`.
- **Checklist de conclusão:**
  - [ ] POST inválido nas funções migradas → 400 e 0 chamada paga
  - [ ] Para cada edge migrada: POST com corpo '[]' → 400
  - [ ] rg -l 'lerCorpo' supabase/functions --glob index.ts | wc -l → ≥ 11
  - [ ] Requisição com corpo inválido em cada função migrada → HTTP 400 com código de erro, nunca 500
  - [ ] Teste-guarda: nenhuma função fora da lista de exceção usa req.json() sem esquema
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-023, F01-F36 → resolvido (E151)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E152 — Padronizar o erro das funções pagas chamadas pela tela

- **Rastreio:** A-079, A-056
- **Onda / ordem:** onda 6 · depois de E151 · paralelizável com E140–E143
- **Objetivo de negócio:** o usuário lê um erro claro e o suporte tem um código para buscar.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-079 (`12` §4.4): O contador de cliques foi corrigido. Falta migrar as outras funções para `respostaDeErro` (error, code, correlation_id). Hoje 14 `index.ts` usam o formato. · A-056 (`12` §4.3): A API pública está limpa (o texto cru vai só para o log). Restam pelo menos 71 respostas em 41 funções que repassam error.message.
- **Escopo — fazer:**
  1. (A-079) Criar teste de catraca que conta as funções sem `respostaDeErro` e trava o número atual (65).
  2. (A-079) Migrar primeiro as funções chamadas pela tela que gastam crédito: lusha-search, lusha-reveal, lusha-decision-makers, oracle-*.
  3. (A-056) Lote 1: trocar por respostaDeErro nas que a tela chama (campanhas, Oráculo, Lusha, e-mail, exportação).
- **Escopo — NÃO fazer:** Manter o campo `error` com texto (as telas leem). Não mudar o formato de scim, public-api e páginas para humano, que têm contrato próprio. O vazamento de texto do banco é a A-056; Não mudar códigos HTTP nem o campo error que a tela lê.
- **Arquivos/objetos esperados:** `supabase/functions/lusha-search/index.ts`, `supabase/functions/lusha-reveal/index.ts`, `supabase/functions/lusha-decision-makers/index.ts`.
- **Checklist de conclusão:**
  - [ ] Forçar erro numa função do lote → corpo com code e correlation_id, sem texto do banco
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-079, A-056
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E153 — Padronizar o erro das funções de IA e de CRM

- **Rastreio:** A-079
- **Onda / ordem:** onda 6 · depois de E152 · paralelizável com E144–E146, E148
- **Objetivo de negócio:** falha de fornecedor externo aparece com mensagem útil.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-079 (`12` §4.4): O contador de cliques foi corrigido. Falta migrar as outras funções para `respostaDeErro` (error, code, correlation_id). Hoje 14 `index.ts` usam o formato.
- **Escopo — fazer:**
  1. Migrar as de IA e CRM: ai-agent, conversation-intel, lead-score-ai, email-writer-bulk, hubspot/salesforce/pipedrive-sync.
- **Escopo — NÃO fazer:** Manter o campo `error` com texto (as telas leem). Não mudar o formato de scim, public-api e páginas para humano, que têm contrato próprio. O vazamento de texto do banco é a A-056.
- **Arquivos/objetos esperados:** `supabase/functions/ai-agent/index.ts`, `supabase/functions/conversation-intel/index.ts`, `supabase/functions/lead-score-ai/index.ts`, `supabase/functions/email-writer-bulk/index.ts`, `supabase/functions/pipedrive-sync/index.ts`.
- **Checklist de conclusão:**
  - [ ] Catraca do teste baixou para o novo total
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-079
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E154 — Padronizar o erro das demais funções e barrar mensagem interna

- **Rastreio:** A-079, A-056
- **Onda / ordem:** onda 6 · depois de E153 · paralelizável com E144–E146, E148
- **Objetivo de negócio:** nenhuma resposta entrega detalhe interno do banco.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-079 (`12` §4.4): O contador de cliques foi corrigido. Falta migrar as outras funções para `respostaDeErro` (error, code, correlation_id). Hoje 14 `index.ts` usam o formato. · A-056 (`12` §4.3): A API pública está limpa (o texto cru vai só para o log). Restam pelo menos 71 respostas em 41 funções que repassam error.message.
- **Escopo — fazer:**
  1. (A-079) Migrar o restante em lotes de até 10, baixando a catraca a cada PR.
  2. (A-056) Lote 2: funções de cron e sincronização.
  3. (A-056) Teste-guarda que varre index.ts e reprova resposta com .message fora de uma lista que só diminui.
- **Escopo — NÃO fazer:** Manter o campo `error` com texto (as telas leem). Não mudar o formato de scim, public-api e páginas para humano, que têm contrato próprio. O vazamento de texto do banco é a A-056; Não mudar códigos HTTP nem o campo error que a tela lê.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/erro-resposta.ts`, `supabase/functions/track-click/index.ts`, `supabase/functions/public-api/index.ts`.
- **Checklist de conclusão:**
  - [ ] grep -rnE '(JSON\.stringify|json|jsonResponse)\(.*([eE]rr|[eE]rror|\be)( as Error)?\)?\??\.message' supabase/functions/*/index.ts | grep -vE 'console|log' | wc -l → 0 (ou só a lista de exceções)
  - [ ] forçar erro numa função do lote 1 → corpo com error genérico, code e correlation_id
  - [ ] rg -l respostaDeErro supabase/functions -g index.ts | wc -l -> sobe a cada lote
  - [ ] npx vitest run --project edge -> passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-056, A-079 → resolvido (E154)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E155 — Seguir o mesmo pedido do começo ao fim nas funções principais

- **Rastreio:** A-052
- **Onda / ordem:** onda 6 · depois de E152 · paralelizável com E145, E146, E148, E149
- **Objetivo de negócio:** achar a causa de uma falha leva minutos.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-052 (`12` §4.3): 55 funções não usam log estruturado nem createLogger, então o identificador que o navegador manda se perde.
- **Escopo — fazer:**
  1. Usar o traceId recebido (convertido para uuid) em gmaps-proxy/index.ts:800 e só gerar novo quando faltar.
  2. Lote 1: logEstruturado em webhook-dispatcher, lusha-reveal, lusha-decision-makers, scrape-queue-worker, oracle-push-crm e send-scheduled-reports.
- **Escopo — NÃO fazer:** Não registrar corpo de requisição, e-mail ou token no log.
- **Arquivos/objetos esperados:** `supabase/functions/gmaps-proxy/index.ts`, `supabase/functions/webhook-dispatcher/index.ts`, `supabase/functions/lusha-reveal/index.ts`, `supabase/functions/lusha-decision-makers/index.ts`, `supabase/functions/scrape-queue-worker/index.ts`.
- **Checklist de conclusão:**
  - [ ] Uma busca real com o mesmo trace no registro das 2 funções
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-052
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E156 — Levar o registro estruturado às rotinas e guardar o erro no mesmo painel

- **Rastreio:** A-052, G02-J6
- **Onda / ordem:** onda 6 · depois de E154, E155 · paralelizável com E148, E149, E157
- **Objetivo de negócio:** erro do servidor aparece onde o administrador já olha.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D32
- **Contexto mínimo:** A-052 (`12` §4.3): 55 funções não usam log estruturado nem createLogger, então o identificador que o navegador manda se perde. · G02-J6 (`02`): Erro da tela é coletado; erro das funções fica só no log do Supabase, sem agrupamento. Avisos externos são o A-053 e o log estruturado é o A-052.
- **Escopo — fazer:**
  1. (A-052) Lote 2: funções de cron e sincronizações de CRM.
  2. (A-052) Guarda: index.ts novo sem log-estruturado reprova, com lista das exceções atuais que só pode diminuir.
  3. (G02-J6) Se seguir a recomendação: função registrarErroDaEdge em supabase/functions/_shared que grava em client_error_reports com origem 'edge'.
- **Escopo — NÃO fazer:** Não registrar corpo de requisição, e-mail ou token no log; Não gravar corpo de requisição nem dado pessoal no erro.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/log-estruturado.ts`, `supabase/functions/gmaps-proxy/index.ts`, `package.json`, `src/lib/reportarErro.ts`.
- **Checklist de conclusão:**
  - [ ] grep -lE 'log-estruturado|createLogger' supabase/functions/*/*.ts | cut -d/ -f3 | sort -u | wc -l → 79 (ou 79 menos as exceções listadas)
  - [ ] disparar uma busca com traceparent conhecido → scrape_jobs.trace_id igual ao enviado
  - [ ] Forçar erro em função de teste → 1 linha nova com origem 'edge' no painel de erros
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-052, G02-J6 → resolvido (E156)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E157 — Limitar o tamanho das 2 leituras de sites de terceiros

- **Rastreio:** A-029
- **Onda / ordem:** onda 6 · depois de E006 · paralelizável com E149, E156, E158
- **Objetivo de negócio:** página gigante não derruba a função.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-029: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Trocar as duas leituras por lerTextoComTeto (_shared/leitura-com-teto.ts).
  2. Remover o parâmetro maxBytes sem uso de fetchWithTimeout ou passar a respeitá-lo.
  3. Incluir os dois arquivos na guarda corpo-de-terceiro-com-teto.test.ts.
- **Escopo — NÃO fazer:** Não mudar o limite de 2 MB já adotado.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/leitura-com-teto.ts`, `supabase/functions/web-scrape-worker/index.ts`, `supabase/functions/_shared/site-email.ts`, `supabase/functions/_shared/__tests__/corpo-de-terceiro-com-teto.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'await res.text\(\)' supabase/functions/web-scrape-worker/index.ts supabase/functions/_shared/site-email.ts → 0
  - [ ] Vitest corpo-de-terceiro-com-teto → verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-029 → resolvido (E157)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E158 — Medir a velocidade real sentida pelo usuário

- **Rastreio:** B06-SC12, A-041
- **Onda / ordem:** onda 6 · depois de E132 · paralelizável com E157
- **Objetivo de negócio:** a melhoria de desempenho segue número real.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D38
- **Contexto mínimo:** B06-SC12 (`06`): O baseline de servidor e de tamanho de arquivos existe em docs/performance.md, mas LCP, INP e CLS seguem sem medição de campo e sem Lighthouse no CI. · A-041 (`12` §4.2): Nada a corrigir hoje: os 227 índices sem uso somam 8 MB e parte sustenta regra única. Falta só marcar a data de reavaliação.
- **Escopo — fazer:**
  1. (B06-SC12) Coletar LCP/INP/CLS amostrados e sem identificar o usuário, em função própria com limite de envio.
  2. (B06-SC12) Tabela com poda de 30 dias e cartão em Monitoramento com p75 por tela.
  3. (B06-SC12) Preencher a seção 1 de docs/performance.md com os números reais.
  4. (A-041) Registrar o critério e a data em docs/performance.md, seção 6.
- **Escopo — NÃO fazer:** Não gravar URL com parâmetro nem dado pessoal; Não apagar índice por scans=0 nesta rodada.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `package.json`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] grep -n 'índices sem uso' docs/performance.md → 1 linha com data
  - [ ] consulta p75 de LCP dos últimos 7 dias → valor numérico por tela
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-041, B06-SC12 → resolvido (E158)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E159 — Verificar a onda 6 em produção: corpo inválido, erro padronizado, limpeza agendada e listagem de empresas

- **Rastreio:** todos os IDs da onda 6: A-030, A-051, B06-AB9, A-019, A-046, A-038, A-039, A-040, A-042, A-035, A-170, A-179, A-057, A-023, F01-F36, A-079, A-056, A-052, G02-J6, A-029, B06-SC12, A-041
- **Onda / ordem:** onda 6 · depois de E139–E158 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando o banco recusa dado errado, responde mais rápido e o erro diz o que aconteceu.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E139–E158: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

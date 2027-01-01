# Matriz de rastreabilidade — Promo Lux V2

276 IDs em aberto. A última etapa de cada linha é a que fecha o item. Preparação (E001) e fechamento (E199, E200) tocam todos os IDs e não se repetem aqui.

## IDs em aberto

| ID | Item | Etapas | Decisão |
| --- | --- | --- | --- |
| A-001 | Consulta MCP só para admin de plataforma e sem cofre/auth | E007 | – |
| A-008 | Matriz de permissões ainda não vale em integrações (…) | E012, E013, E014 | D12 |
| A-009 | Segundo fator ainda não exigido nas demais ações de (…) | E011 | – |
| A-010 | Cadastro aberto ou fechado no Supabase Auth | E002, E003, E027 | D10 |
| A-014 | Funções de plataforma só para admin da plataforma | E010 | – |
| A-015 | Conferir em produção as funções que decidem o vínculo do (…) | E008, E009 | – |
| A-017 | 5 edges ainda usam a primeira empresa do usuário | E015 | resolvido: `_shared/organizacao-ativa.ts` resolve a org do corpo e confere o vínculo por `is_org_member`; só sem o parâmetro usa a padrão. Aplicado em lusha-reveal, message-send, email-writer-bulk, push-send e calendar-sync; front envia a org ativa no reveal (9 testes verdes, #994) |
| A-018 | 149 funções privilegiadas abertas a usuário logado | E016, E017 | – |
| A-019 | 26 funções do banco sem nenhum chamador | E141, E142 | D35, D36 |
| A-020 | Restrição por IP: IPv6 frouxo, edges fora e bloqueio global | E025, E026 | D14 |
| A-021 | Verificação antirrobô no login pronta, falta ligar | E028, E029 | D11 |
| A-023 | 32 edges leem o corpo sem esquema de validação | E150, E151 | – |
| A-024 | 16 tabelas aceitam registro sem empresa dona | E004, E021, E022 | – |
| A-026 | Bloqueio de senha vazada: estado desconhecido | E002, E003, E029 | D11 |
| A-027 | Repositório público | E032 | D09 |
| A-028 | Visões com privilégio de dono ainda acusadas como risco ALTO | E023 | – |
| A-029 | Duas leituras de site de terceiro ainda sem teto de tamanho | E157 | – |
| A-226 | Broadcast e presença sem regra no banco de produção | E003, E024 | D13 |
| R08-21 | Passo 'webhook' das automações nunca encontra o destino | E042 | – |
| R08-48 | Contratos de tratamento de dados com os operadores não (…) | E182 | D42 |
| R08-62 | Teste de isolamento com dois clientes reais nunca roda | E170 | D39 |
| R08-64 | Piso de cobertura de testes abaixo da meta original | E172 | D40 |
| R08-68 | 117 de 139 cenários de QA nunca executados | E171 | resolvido em E171: coluna `teste hoje` recontada em `docs/qa/02-CENARIOS.md` (85 executados/54 rastreados; 67 passou, 24 parcial, 13 só lê código, 10 e2e não rodado, 25 nenhum) |
| R08-7 | Caminho antigo de autenticação da API pública continua no (…) | E019, E020 | – |
| A-030 | Restos de empresas apagadas: ferramenta no ar, limpeza (…) | E139, E140 | D34 |
| A-033 | Alarme falso de rotina parada para rotinas diárias (…) | E037 | – |
| A-034 | Notificações, automações, negócios, passos e resultados (…) | E035 | – |
| A-035 | types.ts atrás do banco em 4 tabelas e 9 colunas | E147 | – |
| A-036 | Produção diferente do que as migrations criam (Lusha (…) | E035, E036 | – |
| A-038 | Regra de moeda dos negócios nunca validada nos dados antigos | E004, E143 | – |
| A-039 | Origem, categoria e etapa aceitam qualquer texto | E004, E143 | D37 |
| A-040 | 4 pares de índices repetidos e 11 ligações sem índice | E144 | – |
| A-041 | 227 de 622 índices sem uso por falta de volume | E158 | D38 |
| A-042 | Regras de acesso chamam auth.uid() por linha | E145, E146 | – |
| A-046 | Visões de diagnóstico sem tela | E142 | D36 |
| A-050 | Assistente de IA conta automações da lixeira | E044 | – |
| A-051 | Coletor de erros do navegador sem limpeza automática e sem (…) | E141 | – |
| A-052 | Rastreio e log estruturado em 24 das 79 funções | E155, E156 | `resolvido`: 79 de 80 funções com log estruturado; `mcp` é auto-gerada e fica de exceção na catraca |
| A-053 | Alertas de operação só dentro do sistema | E135 | D32 |
| A-054 | Avaliações de empresa ainda sem nenhum registro | E077 | D22 |
| A-055 | Raspagem de sites e Instagram nunca produziu resultado | E077 | D22 |
| A-056 | 41 funções do servidor devolvem mensagem interna do banco | E152, E154 | – |
| A-057 | Uso da API pública misturado com o tráfego de teste | E149 | – |
| A-058 | Preferência de aviso do Oráculo salva só no navegador | E051 | – |
| B06-AB9 | Fila de eventos da API pública cresce sem prazo de limpeza | E141 | D35 |
| B06-AU4 | Validade do código por e-mail e cadastro aberto sem (…) | E003, E027 | D10 |
| B06-E11 | Aviso de automação no sino é recusado pelo banco | E034 | – |
| B06-O1 | Especificação antiga da API em docs/openapi.ts continua (…) | E196 | – |
| B06-SC12 | Velocidade real da tela para o usuário não é medida | E158 | D38 |
| B06-SC21 | Sem teste de invasão independente nem prazo de revisão de (…) | E198 | D48 |
| A-061 | Busca comum da Lusha não registra consumo | E058 | – |
| A-062 | Relatório agendado ainda não sai por falta de conta de (…) | E068, E069 | D03 |
| A-063 | Teto de crédito não cobre a busca comum nem o LeadContact | E059, E060, E061 | D02 |
| A-066 | Editor e motor de automação ainda desalinhados | E040, E041 | resolvido: `workflow-phases.ts` so roda todas as fases com `steps` vazio ou formato antigo e nao roda nenhuma em fluxo so de acao/search/segment; `workflow-steps.ts` trata `source`/`search`/`segment` como etapa interna e `action` como passo interno, e `avaliarCondicao` resolve `has_contact` (e-mail ou telefone preenchido); testes `workflow-phases.test.ts` 11 + `workflow-steps.test.ts` 45 = 56 verdes (inclui modelo t2); PR #994 |
| A-067 | Campanhas nunca enviaram: falta conta de e-mail e texto | E068, E071 | D03, D04 |
| A-068 | Webhook só dispara para mudanças feitas pelo próprio criador | E074 | – |
| A-070 | Sondagem de caixa de e-mail nunca comprovada em produção | E072 | D20 |
| A-071 | IA do produto ainda usa por padrão o gateway da Lovable | E081 | D24 |
| A-074 | Automação e raspagem mandam coordenada 0,0 | E043 | resolvido: `omkar-gmaps-config.toCoordinates` devolve '' para lat/lon 0; `_shared/geocodificador.ts` extraido do gmaps-proxy e usado por `workflow-engine/execucao.ts` para resolver `config.location` (sem resultado segue so com o texto); `rg 'lat: "0"' execucao.ts` = 0; vitest omkar 16 + workflow-steps 45 + workflow-phases 11 = 72 verdes; PR #994 |
| A-079 | Formato único de erro só em 14 das 79 funções | E152, E153, E154 | – |
| A-080 | 55 importações do supabase-js com versão flutuante | E129, E130 | D07 |
| A-081 | Consentimento OAuth do servidor MCP pode estar morto | E003, E085 | D26 |
| A-082 | Contadores do simulador Apify ainda saem da função de saúde (…) | E079 | – |
| A-083 | Bright Data e Apify aparecem como opção, mas não coletam (…) | E079 | D23 |
| A-084 | Função gmaps-places-search removida do código, falta sair (…) | E006, E196 | – |
| A-085 | Sobras do Bitrix24 depois da substituição pelo funil próprio | E188, E189, E191 | D44 |
| A-227 | Webhooks de saída prontos e sem nenhum cadastro | E075 | D21 |
| C-08 | Empresas achadas pelo Lux não chegam ao Singu | E184, E185, E186, E187 | D05 |
| C-10 | Lux mantém funil de vendas e campanhas que o manual dá a (…) | E070 | D04 |
| C-11 | Nada impede um vendedor de usar o Lux | E027 | D10 |
| I05-A1 | Guia do modo simulado descreve um motor que não existe mais | E079 | – |
| I05-F1 | Resposta da IA na extração de sites não é validada | E076 | `resolvido`: `conferirComSchema` mantém só os campos do schema pedido e devolve `descartados`; o edge grava em `extracted_json` apenas o conferido |
| I05-F10 | Site feito só em JavaScript sempre falha na raspagem | E077 | D22 |
| I05-F2 | Descoberta de páginas do site existe, mas nenhuma tela usa | E078 | D22 |
| I05-G7 | Exportar dados em CSV não deixa registro | E177 | – |
| I05-I15 | Logotipo da empresa nunca carrega | E054 | – |
| I05-L7 | Busca comum usa um cliente próprio da Lusha | E087 | – |
| I05-O1 | Validade dos acessos de Lusha, LeadContact e LinkedIn não (…) | E004, E083 | – |
| I05-P2 | E-mail enriquecido não é verificado sozinho nem bloqueia (…) | E073 | resolvido: `oracle-enrich-contact` grava `email_validation_status`/`email_validated_at` ao salvar o e-mail (formato+MX sem custo, D20-A); `campaign-enqueue-recipients` exclui `invalido`/`inexistente` de `lusha_contacts` e informa `emailRecusado`; status nulo segue incluído; testes `validacao-email.test.ts` e `lista-destinatarios.test.ts` verdes (285 na suíte shared); PR #994 |
| I05-P6 | Telefone depende de sessão automatizada do LinkedIn | E084 | D25 |
| I05-S1 | Chamada ao CNPJá duplicada em duas funções | E088 | – |
| I05-S6 | Não se sabe se há simulador ligado em produção | E005, E080 | – |
| A-087 | Menu da execução: cancelar e tentar de novo mudam só o (…) | E038, E039 | resolvido: Cancelar chama `gmaps-proxy?action=cancel` (E039) e Tentar Novamente usa `action=retry`, que limpa `external_id`, devolve o job para `pending` pela maquina de estados e insere em `scrape_queue` (a unica fila do worker), com organizacao e papel revalidados; testes `retry-reenfileira-e038.test.ts` 6 verdes; PR #994 |
| A-089 | Cinco exportações CSV ainda sem proteção contra fórmula | E050 | – |
| A-092 | Ainda há cartões sem teclado e botões de ícone sem nome | E090 | – |
| A-093 | Busca cancelada volta a rodar ou a concluir sozinha | E038 | resolvido: as duas sincronizacoes (`runAutoSync` e `action=list`) pulam `cancelled` antes de qualquer update e repetem o DELETE externo; `podeGravar(..., "COMPLETE")` barra transicao ilegal; testes `cancelado-nao-volta-e038.test.ts` 7 verdes; PR #994 |
| A-094 | Ainda há exclusões e revogações com um clique só | E091 | – |
| A-103 | Ferramentas de laboratório continuam dentro do produto | E093 | D28 |
| A-107 | Filtro de raio do mapa não deixa escolher o ponto central | E094 | – |
| A-110 | Resto pequeno de código sem uso no front | E096, E098 | – |
| A-111 | Telas gigantes caras de mudar | E109, E110, E111, E112 | – |
| A-113 | Empresas marcadas como enriquecidas sem dado, antes da (…) | E004, E052 | D18 |
| A-115 | Nenhuma regra de negócio do dono está escrita | E113 | D17 |
| A-117 | Interesse por e-mail e site não vira sinal | E107 | D29 |
| A-118 | Metas, ranking e previsão nunca usados com venda real | E056 | D17 |
| F01-AF7 | Página de status cai junto com o sistema | E136 | D32 |
| F01-AFL11 | Registros técnicos sem limpeza de dados pessoais | E178 | – |
| F01-F36 | Funções que recebem dados sem validação padronizada | E150, E151 | – |
| A-121 | Teste de isolamento entre clientes (rls-tests) agora roda (…) | E115 | – |
| A-122 | E2E não barra merge e os 2 casos de isolamento seguem (…) | E125, E126 | D07 |
| A-123 | CI não reprova alerta ALTO do verificador de segurança do (…) | E124 | – |
| A-124 | Exclusão e exportação LGPD testadas na tela, mas a prova no (…) | E160 | – |
| A-125 | Ranking e metas sem teste de cenário | E161 | – |
| A-126 | Falta teste do enfileiramento do Instagram | E162 | – |
| A-127 | Alertas da fila de erros e ajuste de retentativa sem teste | E162 | – |
| A-129 | Fluxos de busca e revelação Lusha fora do CI e sem clique (…) | E163 | – |
| A-130 | Guarda de permissão pública em tabelas só avisa na PR | E124 | D07 |
| A-132 | Disparo de campanha sem teste de duplicidade | E065 | resolvido: `enviarEtapa` reserva antes de enviar, confirmado por mutação (5 testes vermelhos) e 12/12 verdes; PR #994 |
| A-133 | Dez testes de funções do servidor ainda só rodam na rotina (…) | E164 | – |
| A-135 | Senha do banco de produção segue disponível para qualquer (…) | E118, E119, E120 | D06 |
| A-136 | Merge na main publica site, funções e banco sem revisão de (…) | E127 | D08 |
| A-137 | Publicação das funções do servidor presa esperando aprovação | E006 | D01 |
| A-138 | Recuperação após desastre nunca foi ensaiada | E002, E137 | D33 |
| A-139 | Análise automática de vulnerabilidade do código sem (…) | E123 | D30 |
| A-140 | Rotinas do GitHub: retrato e vigia voltaram. | E117 | – |
| A-141 | Cópias do banco chamariam as funções de produção | E131 | – |
| A-142 | Infraestrutura sem descrição de como remontar | E137 | D33 |
| A-143 | No ambiente de produção, administrador pula a aprovação e (…) | E127 | D08 |
| A-144 | Falha das chamadas agendadas agora é visível, mas o aviso (…) | E004, E132 | – |
| A-145 | Não dá para provar daqui que as funções publicadas são (…) | E006, E122 | – |
| A-146 | Monitor de saúde não tem agendamento | E134 | D31 |
| A-147 | Rotinas agendadas varrem filas vazias sem parar | E133 | D31 |
| A-148 | Falha de chamada agendada pode ser atribuída à rotina errada | E132 | – |
| A-149 | Retrato do banco sem funções publicadas nem configuração de (…) | E002, E121 | D30 |
| A-150 | Uma automação usa ação de terceiro sem trava de versão | E128 | – |
| A-152 | Workflow de teste esquecido ativo no GitHub | E128 | – |
| I07-11 | Navegador do cliente ainda recebe mensagens técnicas em (…) | E197 | – |
| I07-37 | Cinco suítes E2E de fila, Instagram e Oráculo nunca rodam (…) | E165 | – |
| I07-82 | O guarda diário do banco de produção nunca roda | E116 | – |
| Q03-061 | E-mail recusado pelo provedor nunca é reenviado e trava a (…) | E065 | resolvido: reserva `failed` é retomada (limite 3 tentativas/etapa, espera 1 h), `sending`/`sent`/`needs_review` nunca reenviam; tela Reenviar/Dar como enviado via `resolver-revisao`; PR #994 |
| Q04-283 | Cobertura mínima de testes parada no piso de 2/12 | E172 | D40 |
| Q04-284 | Fluxos com usuário logado nunca são testados de ponta a (…) | E166 | – |
| Q04-286 | Falha de rotina noturna, deploy ou migration não avisa (…) | E116 | – |
| Q04-J2 | Enfileiramento de raspagem sem teste de empresa ativa (…) | E162 | – |
| Q04-J3 | Enriquecimento de CNPJ e saúde do cookie Lusha sem teste | E167 | – |
| Q04-J4 | Perfil ideal ativo e limite de 'qualificado' sem teste | E167 | – |
| Q04-J5 | Regras do funil no banco e números do painel sem teste | E161 | – |
| Q04-J6 | Rastreio de abertura e permissão de disparo de campanha sem (…) | E168 | – |
| Q04-J7 | Entrega de webhook e proxies por empresa sem teste | E168 | – |
| Q04-J8 | API pública e empresa excluída sem teste de lixeira e de (…) | E169 | – |
| Q04-J9 | Consulta administrativa, saúde pública e dispensa de (…) | E169 | – |
| A-153 | Política de privacidade e fichas LGPD não citam os (…) | E180, E181 | resolvido em E180: DPA §1 fechou em 16 destinos medidos e o ROPA cita os operadores por operação |
| A-155 | Termos de uso não existem e não foram publicados | E183 | D43 |
| A-160 | Prazo de 90 dias do backup após exclusão não comprovado | E002, E182 | – |
| A-166 | Revisão prometida das funções privilegiadas não acontece | E017, E018 | – |
| A-170 | Três tabelas sem descrição e dois comentários com letras (…) | E148 | – |
| A-174 | Inventário de rotinas agendadas parado em 03/12 | E196 | – |
| A-175 | Inventário de funções do servidor defasado em três | E196 | – |
| A-176 | Manual das funções do servidor descreve 6 de 79 | E196 | – |
| A-179 | Documentos com caracteres de controle no meio das palavras | E148 | – |
| A-183 | Histórico de busca de decisores é gravado sem a empresa do (…) | E053 | – |
| A-184 | Gerador de regras ainda acusa tabela usada sem migration | E196 | – |
| D00-68 | Matriz de cenários de QA parada em 23/11 | E171 | resolvido em E171: coluna `teste hoje` + top-10 sem teste atualizados em 27/12 |
| D12-S81-A028 | Documento de prontidão chama visões com privilégio de dono (…) | E023 | – |
| D12-S81-A071 | ADR-005 descreve IA só pela Lovable, com chave única | E081 | – |
| D12-S81-A135 | Runbooks e comentário do CI descrevem errado onde fica a (…) | E120 | – |
| DLG-DPA-S4-1 | Contratos com operadores e base legal da transferência (…) | E182 | D42 |
| DLG-DPA-S4-3 | Conexão de e-mail pede leitura da caixa inteira e agora (…) | E066, E067, E180 | resolvido em E180: DPA registra que `calendar.events`/`Calendars.ReadWrite` ficam (só evento de tarefa) e o teste `escopo-oauth-conta-email.test.ts` (3 verdes) trava os escopos, sem `calendar` completo nem `.Shared` |
| DLG-DPIA-S2 | Relatório de impacto e LGPD.md descrevem como aberto o que (…) | E180 | resolvido: R2, R6 e R10 do DPIA com evidência de produção (521 migrations) e sem `aguardando merge` nem `até a migration` em LGPD.md/LGPD-DPIA.md |
| DLG-DPIA-S6-1 | Pessoa prospectada não tem canal próprio para pedir acesso (…) | E176 | D41 |
| DLG-LGPD-S4 | Eliminação de conta não encerra o login nem alcança tabelas (…) | E174, E175 | D41 |
| DLG-ROPA-S1 | Registro de operações LGPD não cobre dados que entraram em (…) | E180 | resolvido: `LGPD-ROPA.md` tem as operações 12 (espelho), 13 (mensageria) e 14 (login/consentimento) com finalidade, base, retenção e origem, e cita as 7 tabelas do checklist |
| DLG-ROPA-S1-2 | Tentativas de login guardam e-mail e IP sem prazo de (…) | E179 | D35 |
| DPEN-S0 | Itens 'não executar ainda': chave própria do cliente, dados (…) | E195 | D45 |
| DPEN-S5-3 | Site antigo da Lovable ainda pode estar no ar | E005, E082 | D24 |
| G02-A4 | Negócios não têm visibilidade privada, de time ou da (…) | E106 | D16 |
| G02-A7 | Transferência de carteira não cobre campanhas, e o dono da (…) | E031 | – |
| G02-B3 | Linha do tempo existe por empresa, não por contato | E100 | – |
| G02-D7 | Custo de enriquecimento sem preço cadastrado | E061 | D02 |
| G02-D8 | Empresa sem CNPJ nunca é reenriquecida | E101 | – |
| G02-E1 | Passos do workflow não podem ser arrastados | E102 | – |
| G02-G11 | Notificação push depende de chave no build da Vercel. | E002, E005, E135 | D32 |
| G02-G6 | Sincronização com CRM descarta em silêncio conta nova do (…) | E086 | D27 · `bloqueado`: mapa de etapas do CRM (partes 2 e 3), sem resposta; só o aviso foi feito |
| G02-G9 | WhatsApp Business e SMS prontos e nunca ligados | E133 | D31 |
| G02-H10 | Envio da trilha de auditoria para sistema externo pronto e (…) | E133 | D31 |
| G02-H14 | Teste de invasão externo nunca contratado | E198 | D48 |
| G02-I5 | Análise de ligação limitada a áudio de 15 MB e nunca (…) | E055 | – |
| G02-J6 | Erro das funções do servidor não vai para ferramenta de (…) | E156 | D32 · `resolvido`: `registrar-erro-da-edge.ts` grava `origem='edge'` em `client_error_reports`, com função e `trace_id` |
| G02-Q1 | Tarefa de negócio excluída não tem lixeira | E091 | D28 |
| G02-R2.5 | Sequência de campanha não ramifica por abertura, clique ou (…) | E195 | D46 |
| O23-FeatureFlag | Tipo FeatureFlag exportado e sem uso | E097 | – |
| O23-TIER_LABEL | Rótulos de temperatura do lead duplicados | E096 | – |
| O23-VIEW_ICONS | Segunda tabela de ícones da paleta sem uso | E096 | – |
| O23-WebScrapePaginaDescoberta | Tipo WebScrapePaginaDescoberta sem uso | E097 | – |
| O23-atalhos-de-papel | Atalhos isManager, isSDR e isViewer sem tela que use | E097 | – |
| O23-dlqCategoryRetryable | Segundo caminho para saber se falha pode ser reenviada | E097 | – |
| O23-gmaps-places-search | Função antiga de busca paga no Google pode continuar no ar | E006, E191 | – |
| O23-sanitizeEmail | sanitizeEmail usada só em teste | E097 | – |
| O23-sanitizeInput | sanitizeInput usada só em teste | E097 | – |
| O23-staleCronNames | Painel conta rotinas atrasadas, mas não usa a função que dá (…) | E097 | – |
| O23-teto-places | Contingência da raspagem paga o Google sem limite por hora | E063 | `resolvido`: `fetchPlacesComTeto` confere o contador `gmaps-places-search` (240/h por organização) antes da consulta paga nos cinco caminhos (gmaps-proxy releitura e contingência, scrape-queue-worker, workflow-engine busca e enrich) |
| O23-teto-places-unidade | Limite de 240 por hora conta raspagens, não consultas pagas | E062 | D02 |
| O23-useMembershipAuditLog | Versão antiga do histórico de membros sem uso | E097 | – |
| O23-useRecentCompanies | Consulta antiga de empresas recentes sem uso | E097 | – |
| O23-use_places_api_new | Chave 'Places API (New)' pronta e desligada | E064 | D02 |

## Excluídos

| ID | Motivo |
| --- | --- |
| C-01 a C-05 | Correção é no manual do ecossistema, em outro repositório; nada a fazer no Lux |
| A-002 | Já resolvido: Teste de RLS só para admin de plataforma |
| A-003 | Já resolvido: Relatório agendado preso à própria organização |
| A-004 | Já resolvido: Tokens da caixa de e-mail fora do alcance dos usuários |
| A-005 | Já resolvido: Convite vale só para o e-mail convidado |
| A-006 | Já resolvido: Download só do próprio export |
| A-007 | Já resolvido: Entrega de webhook revalida cada redirecionamento |
| A-011 | Já resolvido: Funções privilegiadas revalidam a organização |
| A-012 | Já resolvido: Política de conteúdo por cabeçalho e bloqueio de iframe |
| A-013 | Já resolvido: Trilha de auditoria não pode ser alterada |
| A-016 | Já resolvido: Visitante sem leitura nas tabelas do produto |
| A-022 | Já resolvido: Tabelas sensíveis com trilha de auditoria |
| A-031 | Já resolvido: Montagem da lista de destinatários da campanha recusada pelo banco |
| A-032 | Já resolvido: Alerta de provedor fora do ar quebrava ao avisar |
| A-037 | Já resolvido: Registro de migrations conferido com produção |
| A-044 | Já resolvido: Migrations com horário inválido no nome |
| A-045 | Já resolvido: Funções sem caminho de busca fixo |
| A-047 | Não se aplica mais: Histórico de migrations com tabelas de outro aplicativo (ponto) |
| A-048 | Já resolvido: Passo Aguardar não segurava o fluxo |
| A-049 | Já resolvido: Raspagem travada morria sem ir para a fila de erros |
| A-059 | Já resolvido: Máquina de estados do job de raspagem diferente do banco |
| A-060 | Já resolvido: Medidor diário de SLA |
| A-064 | Já resolvido: Análise de conversa por IA grava no histórico do negócio |
| A-065 | Já resolvido: Nota de lead por IA usa nome, empresa e sinais certos |
| A-069 | Já resolvido: Sincronização automática com HubSpot, Salesforce e Pipedrive |
| A-072 | Já resolvido: Toda chamada externa tem prazo |
| A-075 | Já resolvido: Cache de robots.txt grava e lê os campos certos |
| A-077 | Já resolvido: Entrega de webhook com horário na assinatura |
| A-078 | Já resolvido: Aviso de automação por e-mail e push |
| A-086 | Já resolvido: Botões manuais do Instagram, de respostas de e-mail e de cookies falhavam para (…) |
| A-091 | Já resolvido: Abas do Monitoramento estouravam a tela em notebook |
| A-095 | Já resolvido: Sinais mostravam só 50 e pediam o código da empresa |
| A-097 | Já resolvido: Campanha não mostrava conversão por passo |
| A-099 | Já resolvido: Telas administrativas abriam sem saída |
| A-100 | Já resolvido: PDF do Analytics saía sem gráficos |
| A-101 | Já resolvido: Usuário não trocava a foto de perfil |
| A-102 | Já resolvido: Menu com telas repetidas |
| A-104 | Já resolvido: Esc volta de tela sem estar documentado |
| A-105 | Já resolvido: Atividade do workspace sumia ao recarregar |
| A-106 | Já resolvido: Contagens dos filtros eram aproximadas |
| A-108 | Já resolvido: Automação sem histórico de execuções na tela |
| A-112 | Já resolvido: Papéis globais e novidades só mudavam por intervenção técnica |
| A-114 | Já resolvido: Desligar gasto com CNPJá valia só no navegador |
| A-116 | Já resolvido: Negócio podia ir para Perdido sem motivo |
| A-119 | Já resolvido: Enriquecer em massa e mapa sobrescreviam edição de colega |
| A-120 | Já resolvido: Valores de etapa do código alinhados aos do banco |
| A-128 | Já resolvido: Disputa de dois workers pela mesma tarefa já é testada |
| A-131 | Já resolvido: Limite de tentativas de login e segundo fator já têm teste de comportamento |
| A-134 | Já resolvido: Revelação Lusha já tem teste de contrato com o formato do fornecedor |
| A-154 | Já resolvido: Plano de incidente sem roteiro de comunicação à ANPD e aos titulares |
| A-156 | Já resolvido: Registro de consentimento do titular não existia |
| A-157 | Já resolvido: Exclusão da própria conta dependia de um admin |
| A-158 | Já resolvido: Pedido de exclusão deixava cópias em respostas, pesquisas, empresa e busca de (…) |
| A-159 | Já resolvido: Último IP visível para qualquer colega |
| A-161 | Já resolvido: Roteiro de desastre sem caminho para drenar a fila de todas as empresas |
| A-168 | Já resolvido: Diagrama do banco mostrava ligações inexistentes |
| A-228 | Já resolvido: Botão Excluir volta a excluir |
| C-09 | Já resolvido: Lux não escreve nem lê mais do Bitrix24 |
| A-186 | Já resolvido até 14/12 (`12` §7): Listagem de empresas de todos os clientes aberta a qualquer admin |
| A-187 | Já resolvido até 14/12 (`12` §7): Chave de API na lixeira continuava liberando a API. |
| A-188 | Já resolvido até 14/12 (`12` §7): Webhook na lixeira continuava recebendo dados |
| A-189 | Já resolvido até 14/12 (`12` §7): Mapa podia executar código malicioso de site raspado |
| A-190 | Já resolvido até 14/12 (`12` §7): Saúde interna da plataforma visível a qualquer cliente |
| A-191 | Já resolvido até 14/12 (`12` §7): Tempo real protegido por organização (decisão revista) |
| A-192 | Já resolvido até 14/12 (`12` §7): Token SCIM guardado só em hash |
| A-193 | Já resolvido até 14/12 (`12` §7): Funções de SQL livre removidas |
| A-194 | Já resolvido até 14/12 (`12` §7): Itens na lixeira escondidos; só admin restaura |
| A-195 | Já resolvido até 14/12 (`12` §7): Caches Apollo e CNPJ fora do alcance do usuário |
| A-196 | Já resolvido até 14/12 (`12` §7): Todas as tabelas com proteção por linha |
| A-197 | Já resolvido até 14/12 (`12` §7): Arquivos de exportação em depósito privado |
| A-198 | Já resolvido até 14/12 (`12` §7): Detecção e bloqueio de segredo no repositório público |
| A-199 | Já resolvido até 14/12 (`12` §7): Tela de Monitoramento só para admin |
| A-200 | Já resolvido até 14/12 (`12` §7): Menu não presume admin enquanto carrega |
| A-201 | Já resolvido até 14/12 (`12` §7): Proteções pontuais sem regressão (login atômico, link rastreado expira, OAuth (…) |
| A-202 | Já resolvido até 14/12 (`12` §7): Banco recriado do zero quebraria o salvamento de contatos Lusha |
| A-203 | Já resolvido até 14/12 (`12` §7): Notificações duplicadas por gatilhos repetidos |
| A-204 | Já resolvido até 14/12 (`12` §7): Gráfico de saúde da fila de erros ganhou histórico |
| A-205 | Já resolvido até 14/12 (`12` §7): Tabela de monitoramento de QA com limpeza diária |
| A-206 | Já resolvido até 14/12 (`12` §7): Trilha de eventos das automações gravada |
| A-207 | Já resolvido até 14/12 (`12` §7): Vínculo formal com a organização em todas as tabelas |
| A-208 | Já resolvido até 14/12 (`12` §7): Itens de banco sem regressão (CNPJ e situação validados, data de fechamento (…) |
| A-209 | Já resolvido até 14/12 (`12` §7): Visões do Lusha protegidas |
| A-210 | Já resolvido até 14/12 (`12` §7): Itens de backend sem regressão (portão em toda função pública, API escopada por (…) |
| A-211 | Já resolvido até 14/12 (`12` §7): Raspagem sem identificador do provedor não fica 'rodando para sempre'. |
| A-212 | Já resolvido até 14/12 (`12` §7): Integrações que passaram a funcionar entre 05/12 e 14/12 (sync automático do (…) |
| A-213 | Já resolvido até 14/12 (`12` §7): Automações agendadas rodam sozinhas |
| A-214 | Já resolvido até 14/12 (`12` §7): Campanha sem duplicar envio e com variáveis. |
| A-215 | Já resolvido até 14/12 (`12` §7): Telas corrigidas entre 05/12 e 14/12 (ajuda sem domínio morto, atalhos Alt+N (…) |
| A-216 | Já resolvido até 14/12 (`12` §7): Telas sem regressão (lista paginada, aviso de configuração faltando, pacote de (…) |
| A-217 | Já resolvido até 14/12 (`12` §7): Régua única de lead qualificado (60) e pesos do perfil ideal. |
| A-218 | Já resolvido até 14/12 (`12` §7): 'Hoje' no fuso certo e atraso LGPD nunca negativo |
| A-219 | Já resolvido até 14/12 (`12` §7): CI barra biblioteca com vulnerabilidade alta |
| A-220 | Já resolvido até 14/12 (`12` §7): Guardas de CI ativas (banco consulta produção, filtro por organização (…) |
| A-221 | Já resolvido até 14/12 (`12` §7): Agendamentos do banco limpos e saudáveis (sem duplicados nem inativos, 51 (…) |
| A-222 | Já resolvido até 14/12 (`12` §7): Infra sem regressão (CI instala versões travadas, hook de commit, grafo em (…) |
| A-223 | Já resolvido até 14/12 (`12` §7): Destinatário se descadastra sozinho; registro de operações, avaliação de (…) |
| A-224 | Já resolvido até 14/12 (`12` §7): Encarregado (DPO) publicado; auditoria guardada 5 anos |
| A-225 | Já resolvido até 14/12 (`12` §7): Documentos corrigidos (contagem de workflows, Vercel como produção, cobertura (…) |
| `docs/auditoria-design/PLANO-150.md` | Plano próprio de design, fora desta auditoria |


| ID | Item | Motivo |
| --- | --- | --- |
| A-025 | Login único (SSO) e discador ausentes. | concluída em E195 · PR #834 |
| R08-40 | Integração com RD Station fora do produto | concluída em E195 · PR #834 |
| R08-56 | Cobrança e limite de assentos nunca iniciados | concluída em E195 · PR #834 |
| A-043 | Extensões do banco sem documentação. | concluída em E192 · PR #834 |
| A-073 | Navegador ainda tem permissão para falar com o Nominatim | concluída em E095 · PR ##773 |
| A-076 | Enriquecimento via People Data Labs nunca começou | concluída em E195 · PR #834 |
| C-06 | Documento de fontes ainda diz que o espelho não foi aplicado | concluída em E191 · PR #834 |
| C-07 | README e ESTADO_ATUAL com números de outra época | concluída em E192 · PR #834 |
| I05-A3 | Painel do Instagram lê a fila no formato errado | concluída em E048 |
| I05-F3 | Busca na web, captura de tela, marca e resumo de página | concluída em E195 · PR #834 |
| I05-F8 | Liga-desliga da raspagem de sites por organização | concluída em E195 · PR #834 |
| I05-I14 | Cobrança por usuário (Stripe ou Paddle) | concluída em E195 · PR #834 |
| I05-I18 | Escolha da região dos dados por organização | concluída em E195 · PR #834 |
| I05-L1 | Guia da Lusha manda configurar segredo na Lovable | concluída em E191 · PR #834 |
| I05-P7 | Celular do contato não é validado | concluída em E195 · PR #834 |
| I05-S3 | Guia de serviços externos apresenta um retrato de agosto | concluída em E191 · PR #834 |
| A-088 | Cartões do painel ainda mostram tendência sem histórico | concluída em E045 · PR ##814 |
| A-090 | Ctrl+K não abre o contato nem o workflow encontrado | concluída em E049 |
| A-096 | Doze blocos ainda mostram 'nada cadastrado' quando a (…) | concluída em E046 · PR #2026-12-26 |
| A-098 | Cores fixas ignoram tema claro e peles | concluída em E092 · PR ##770 |
| A-109 | Avisos em inglês e textos com acento quebrado ainda aparecem | concluída em E047 · PR ##814 |
| F01-AF14 | Escolha de país dos dados por cliente não existe | concluída em E195 · PR #834 |
| F01-AF8 | Aviso de novidades existe e está vazio | concluída em E108 |
| F01-AFL12 | Buscas do Google Maps sem cache de resultado | concluída em E194 · PR #834 |
| F01-F33 | Login com Google não comprovado em produção | concluída em E003, E030 |
| A-151 | Rotina noturna local e trava de pasta sem prova | concluída em E193 · PR #834 |
| I07-102 | Guia de integrações externas descreve o estado de meses (…) | concluída em E191 · PR #834 |
| I07-23 | ADR-012 cita relatório com nome que não existe | concluída em E194 · PR #834 |
| I07-59 | Runbook de migrations descreve um fluxo que não existe mais | concluída em E193 · PR #834 |
| I07-65 | Modelo de migration não fala da lista obrigatória de (…) | concluída em E193 · PR #834 |
| I07-79 | Tabela de scripts da automação local está incompleta | concluída em E193 · PR #834 |
| A-162 | Documentos dizem que o plano de QA está 300 de 300 concluído | concluída em E194 · PR #834 |
| A-163 | Plano de QA manda apagar arquivos em uso | concluída em E194 · PR #834 |
| A-164 | Instruções dos agentes (AGENTS.md e guias) com fatos errados | concluída em E191 · PR #834 |
| A-165 | README e documentos-guia com contagens velhas | concluída em E192 · PR #834 |
| A-167 | Placar de maturidade enterprise inflado (90%) | concluída em E195 · PR #834 |
| A-169 | Rodadas de engenharia (R18 a R40) com relatório simulado e (…) | concluída em E194 · PR #834 |
| A-171 | Métricas e alertas dos ADRs sem uso real para validar | concluída em E194 · PR #834 |
| A-172 | Relatório 'final' de auditoria vende 10/10 e rotina que não (…) | concluída em E194 · PR #834 |
| A-173 | Documento de tabelas principais incompleto e com hospedagem (…) | concluída em E192 · PR #834 |
| A-177 | ADRs com afirmações erradas (extensões em public e chave de (…) | concluída em E194 · PR #834 |
| A-178 | Modelo de migration manda usar canal da Lovable (morto) | concluída em E193 · PR #834 |
| A-180 | Documento de auditoria anuncia Sentry que não existe | concluída em E194 · PR #834 |
| A-181 | Registros de QA com dado superado | concluída em E194 · PR #834 |
| A-182 | Relatório de 05/12 sem marca de superado | concluída em E194 · PR #834 |
| A-185 | Registro de mudanças parado desde julho | concluída em E193 · PR #834 |
| D00-40 | Integração com RD Station | concluída em E195 · PR #834 |
| D00-56 | Cobrança por plano e assentos | concluída em E195 · PR #834 |
| D12-S81-A023 | ADR-003 afirma lista de origens e Zod em todas as funções | concluída em E194 · PR #834 |
| G02-A5 | Cobrança por assento (Stripe ou Paddle) não existe | concluída em E195 · PR #834 |
| G02-C6 | Envio no melhor horário é só janela fixa, sem aprender com (…) | concluída em E195 · PR #834 |
| G02-D1 | Outras bases de dados de contato (Apollo, ZoomInfo, Hunter (…) | concluída em E195 · PR #834 |
| G02-DOC | Documento de gaps enterprise diz 'Inexistente' para o que (…) | concluída em E195 · PR #834 |
| G02-E8 | Biblioteca de modelos de workflow é local, sem troca entre (…) | concluída em E195 · PR #834 |
| G02-F1 | Painel inicial não permite criar bloco próprio | concluída em E195 · PR #834 |
| G02-F3 | Etapas do funil não podem ser reordenadas nem marcadas como (…) | concluída em E103 · PR ##796 |
| G02-F4 | Análise por mês de entrada não separa por origem nem mede (…) | concluída em E104 · PR ##802 |
| G02-F5 | Atribuição de receita só conta campanha de e-mail | concluída em E104 · PR ##802 |
| G02-G1 | API pública não tem GraphQL | concluída em E195 · PR #834 |
| G02-G10 | Extensão do Chrome só instala em modo desenvolvedor | concluída em E195 · PR #834 |
| G02-G5 | App no marketplace do Zapier ou Make não publicado | concluída em E195 · PR #834 |
| G02-G8 | Sem link público de agendamento (tipo Calendly) | concluída em E195 · PR #834 |
| G02-H1 | Login corporativo único (SSO/SAML) não existe | concluída em E195 · PR #834 |
| G02-H12 | Chave de criptografia do próprio cliente (BYOK) não existe | concluída em E195 · PR #834 |
| G02-H6 | Certificações SOC 2 e ISO 27001 não iniciadas | concluída em E195 · PR #834 |
| G02-H9 | Escolha de região dos dados por empresa cliente não existe | concluída em E195 · PR #834 |
| G02-I7 | Dados de intenção de compra de terceiros (Bombora, G2) não (…) | concluída em E195 · PR #834 |
| G02-I9 | Agente de voz e discador não existem | concluída em E195 · PR #834 |
| G02-J4 | Central de ajuda sem vídeos e sem chat ao vivo | concluída em E195 · PR #834 |
| G02-J8 | Ambiente de testes por cliente não existe | concluída em E195 · PR #834 |
| G02-P3 | Integração com RD Station não existe | concluída em E195 · PR #834 |
| G02-Q4 | Importação de planilha não deixa escolher as colunas e (…) | concluída em E105 · PR ##774 |
| O23-ActionFeedback | Componente ActionFeedback sem uso | concluída em E096 · PR ##775 |
| O23-DeliveryStatus | Tipo DeliveryStatus incompleto e sem uso | concluída em E096 · PR ##775 |
| O23-TableSkeleton | Apelido TableSkeleton sem uso | concluída em E096 · PR ##775 |
| O23-WarmupState | Tela de aquecimento de e-mail não mostra o dia nem quantos (…) | concluída em E099 · PR #804 |
| O23-atalho-avancar | Botão Avançar anuncia o atalho Alt+→, que não existe | concluída em E099 · PR #804 |
| O23-companyNome | Diálogo de editar contato não diz de qual empresa ele é | concluída em E099 · PR #804 |
| O23-getScoreTierLabel | Função getScoreTierLabel usada só em teste | concluída em E096 · PR ##775 |
| O23-isLostStage | Função isLostStage sem uso | concluída em E096 · PR ##775 |
| O23-lovable-index | Login antigo da Lovable ainda no repositório | concluída em E096 · PR ##775 |
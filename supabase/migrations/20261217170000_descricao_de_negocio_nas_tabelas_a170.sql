-- =============================================================================
-- A-170: cada tabela passa a dizer, no proprio banco, para que serve
-- =============================================================================
-- 110 das 146 tabelas de `public` nao tinham `COMMENT ON TABLE`. Quem le o
-- schema (dono, auditoria, e os geradores de contexto em
-- `docs/contexto/regras/` e `docs/contexto/supabase/`) via so nome de coluna.
-- O texto abaixo diz, em uma linha e em PT-BR, o que cada tabela guarda e a
-- quem pertence. Sem DDL de estrutura: so comentario, reversivel e sem efeito
-- em dado nenhum.
--
-- Fonte de cada descricao: as colunas da propria tabela no banco de teste com
-- as 443 migrations replicadas, cruzadas com quem a escreve/le em `src/` e
-- `supabase/functions/`. Onde a funcao real nao era inequivoca, a frase diz o
-- que a tabela guarda e nao inventa a intencao.

-- ---------------------------------------------------------------- Cadastro
COMMENT ON TABLE public.organizations IS 'Workspace (empresa cliente) que separa todos os dados do produto; guarda dono, apelido na URL, exigencia de MFA, bloqueio por IP e enriquecimento automatico por CNPJ.';
COMMENT ON TABLE public.organization_members IS 'Vinculo de uma pessoa com uma organizacao e o papel dela (admin, manager, sdr, viewer). E a tabela que todas as politicas de acesso consultam.';
COMMENT ON TABLE public.organization_invites IS 'Convites para entrar na organizacao: token de uso unico, papel oferecido, validade e se foi aceito ou revogado.';
COMMENT ON TABLE public.profiles IS 'Dados do usuario que nao ficam no `auth.users`: nome exibido, avatar, tema escolhido, preferencias de notificacao e se concluiu o onboarding.';
COMMENT ON TABLE public.user_roles IS 'Papel GLOBAL da pessoa na plataforma (nao o da organizacao). Fonte de `has_role`, usada nas telas de administracao do produto.';
COMMENT ON TABLE public.role_permissions IS 'Matriz de permissoes por papel e recurso (ver, criar, alterar, excluir, gerenciar). O menu, a tela e o banco leem daqui.';

-- -------------------------------------------------------------- Prospeccao
COMMENT ON TABLE public.companies IS 'Empresa prospectada: cadastro, contato, dados de enriquecimento, nota IPC e ciclo de vida. E o registro central da prospeccao.';
COMMENT ON TABLE public.stakeholders IS 'Pessoa de contato dentro de uma empresa prospectada (cargo, area, senioridade, e-mail, telefone, LinkedIn).';
COMMENT ON TABLE public.intent_signals IS 'Sinal de intencao de compra detectado para uma empresa (vaga, noticia, mudanca de time), com tipo e forca.';
COMMENT ON TABLE public.ipc_config IS 'Configuracao do calculo do IPC (perfil de cliente ideal): criterios e pesos. So uma pode estar ativa por organizacao.';
COMMENT ON TABLE public.lead_scores IS 'Nota de lead calculada por stakeholder, com a faixa (tier), os sinais que pesaram e a versao do modelo.';
COMMENT ON TABLE public.next_best_actions IS 'Proxima acao sugerida para um negocio ou contato (canal, prioridade e motivo), com registro de quando foi dispensada.';
COMMENT ON TABLE public.company_reviews IS 'Avaliacoes publicas da empresa (nota, texto e resposta do dono) trazidas do Google Maps.';
COMMENT ON TABLE public.bulk_imports IS 'Cada importacao de planilha: arquivo, quantas linhas entraram, quantas foram puladas e os erros por linha.';

-- ------------------------------------------------------------------ Vendas
COMMENT ON TABLE public.deals IS 'Negociacao do funil de vendas: valor, etapa, empresa, contato, previsao de fechamento e tags.';
COMMENT ON TABLE public.deal_stages IS 'Etapas do funil da organizacao (nome, cor, ordem e probabilidade) usadas no quadro de negociacoes.';
COMMENT ON TABLE public.deal_activities IS 'Historico de interacoes de uma negociacao (ligacao, reuniao, nota), em ordem de tempo.';
COMMENT ON TABLE public.deal_tasks IS 'Tarefa ligada a uma negociacao: titulo, prazo, lembrete, prioridade e conclusao.';
COMMENT ON TABLE public.deal_predictions IS 'Previsao calculada para a negociacao: probabilidade de ganho, data provavel de fechamento, valor ponderado e o que pesou.';

-- --------------------------------------------------------------- Campanhas
COMMENT ON TABLE public.campaigns IS 'Campanha de prospeccao por e-mail: sequencia de passos, publico, periodo e os numeros consolidados (enviados, abertos, respondidos, reunioes).';
COMMENT ON TABLE public.campaign_recipients IS 'Pessoa incluida numa campanha e o estado dela na sequencia: passo atual, aberturas, cliques, resposta e descadastro.';
COMMENT ON TABLE public.campaign_messages IS 'Cada e-mail realmente enviado por uma campanha: passo, conta de envio, provedor, identificadores da mensagem e estado da entrega.';
COMMENT ON TABLE public.campaign_replies IS 'Resposta recebida em uma campanha (remetente, assunto, trecho e corpo), ligada ao destinatario e a mensagem original.';
COMMENT ON TABLE public.campaign_events IS 'Evento de rastreio de campanha (abertura, clique, descadastro) com URL, IP e agente, usado para montar as taxas.';
COMMENT ON TABLE public.campaign_warmup_state IS 'Aquecimento da campanha: em que dia da rampa ela esta e quantos e-mails ja sairam hoje.';
COMMENT ON TABLE public.warmup_profiles IS 'Regra de aquecimento da organizacao: quantos e-mails por dia no inicio, incremento, teto, dias da semana e janela de envio.';
COMMENT ON TABLE public.email_accounts IS 'Caixa de e-mail conectada (Gmail/Outlook) usada para enviar e ler respostas: credenciais OAuth, estado da sincronizacao e erros.';
COMMENT ON TABLE public.email_templates IS 'Modelo de e-mail reutilizavel (assunto, corpo, variaveis, sequencia) com contagem de uso e versao.';
COMMENT ON TABLE public.email_suppressions IS 'Lista de e-mails que nao podem ser abordados (descadastro, retorno invalido, pedido do titular), com motivo e origem.';

-- -------------------------------------------------------------- Automacoes
COMMENT ON TABLE public.workflows IS 'Automacao montada no editor: a sequencia de passos, a configuracao e o resumo dos resultados (leads processados e qualificados).';
COMMENT ON TABLE public.workflow_runs IS 'Cada execucao de uma automacao: estado, passo atual, resultados, erro e os campos de pausa (`waiting_until`, `paused_*`) usados pela espera entre passos.';
COMMENT ON TABLE public.workflow_run_events IS 'Linha do tempo de uma execucao (inicio, pausa, retomada, fim), com chave de deduplicacao para nao repetir evento.';
COMMENT ON TABLE public.automation_steps IS 'Passo de uma execucao de automacao ou raspagem, com estado, mensagem e o retorno de cada etapa.';
COMMENT ON TABLE public.automation_execution_logs IS 'Log detalhado das execucoes de automacao: fase, nivel, mensagem e o que originou cada linha. E o que a tela de diagnostico mostra.';
COMMENT ON TABLE public.automation_alerts IS 'Quem quer ser avisado de qual evento de automacao e por qual canal.';
COMMENT ON TABLE public.agent_chat_messages IS 'Conversa do assistente de IA dentro do produto: pergunta e resposta, por usuario e organizacao.';

-- ---------------------------------------------------------------- Raspagem
COMMENT ON TABLE public.scrape_jobs IS 'Tarefa de raspagem pedida pelo usuario (Google Maps e afins): configuracao, estado, quantidade de resultados e erro.';
COMMENT ON TABLE public.scrape_queue IS 'Fila de trabalho da raspagem: payload, tentativas, proxima tentativa, reserva do worker e prioridade.';
COMMENT ON TABLE public.scrape_results IS 'Resultado bruto de uma raspagem, ligado a tarefa e a empresa criada, com a marca de ja processado.';
COMMENT ON TABLE public.scrape_dead_letter IS 'Item de raspagem que falhou ate o limite de tentativas; fica aqui para reprocessamento manual.';
COMMENT ON TABLE public.scrape_worker_state IS 'Estado de cada worker de fila: quando pode rodar de novo, tamanho do ultimo lote e quantos lotes vieram vazios.';
COMMENT ON TABLE public.instagram_scrape_queue IS 'Fila de raspagem do Instagram (perfil ou publicacao), com reserva do worker e politica de nova tentativa.';
COMMENT ON TABLE public.instagram_scrape_results IS 'Resultado de uma raspagem do Instagram: conteudo normalizado e payload bruto do provedor.';
COMMENT ON TABLE public.instagram_scrape_dead_letter IS 'Item da fila do Instagram que esgotou as tentativas, com a classe do erro, para reprocessamento.';
COMMENT ON TABLE public.web_scrape_queue IS 'Fila de leitura de paginas da web: URL, formatos pedidos, esquema de extracao e limites por tarefa.';
COMMENT ON TABLE public.web_scrape_results IS 'Conteudo extraido de uma pagina (titulo, descricao, markdown, links e JSON extraido) com o status HTTP da coleta.';
COMMENT ON TABLE public.web_scrape_dead_letter IS 'Tarefa de leitura de pagina que falhou ate o limite, com motivo, para reprocessamento.';
COMMENT ON TABLE public.robots_cache IS 'Cache do robots.txt por host, com validade, para respeitar o que cada site permite raspar.';
COMMENT ON TABLE public.org_proxies IS 'Proxies de saida cadastrados pela organizacao para a raspagem, com contagem de uso.';
COMMENT ON TABLE public.org_scrape_rate_limits IS 'Teto de raspagem da organizacao: quantas tarefas ao mesmo tempo e quantas por hora.';
COMMENT ON TABLE public.job_exports IS 'Pedido de exportacao do resultado de uma raspagem (formato, estado e link do arquivo).';

-- ------------------------------------------------ Enriquecimento e Oraculo
COMMENT ON TABLE public.cnpj_enrich_queue IS 'Fila de enriquecimento por CNPJ: estado, tentativas, proxima tentativa e o retorno do provedor.';
COMMENT ON TABLE public.cnpj_enrich_cache IS 'Cache da consulta por CNPJ por provedor, com validade e contagem de acertos, para nao pagar duas vezes pelo mesmo dado.';
COMMENT ON TABLE public.cnpj_enrich_rate_state IS 'Controle de ritmo das chamadas de CNPJ por provedor (janela e quantidade no periodo).';
COMMENT ON TABLE public.lusha_contacts IS 'Contato devolvido pelo Oraculo (Lusha): nome, cargo, area, e-mail, telefone e o payload bruto do provedor.';
COMMENT ON TABLE public.lusha_search_sessions IS 'Cada busca de contatos no Oraculo: o que foi pedido, quantos vieram, quantos foram enriquecidos e o estado da sessao.';
COMMENT ON TABLE public.lusha_dm_search_history IS 'Historico de busca de decisores por dominio ou LinkedIn, com quantos foram encontrados e quanto demorou.';
COMMENT ON TABLE public.lusha_credit_usage_log IS 'Consumo de creditos do Oraculo por chamada: operacao, creditos cobrados e registros devolvidos.';
COMMENT ON TABLE public.apollo_search_cache IS 'Cache de busca por dominio no Apollo, com validade e contagem de acertos.';
COMMENT ON TABLE public.apollo_rate_state IS 'Controle de ritmo das chamadas ao Apollo por minuto e por dia, incluindo bloqueio temporario apos erro.';
COMMENT ON TABLE public.oracle_rate_limits IS 'Teto de uso do Oraculo por organizacao e por acao, contado em janelas de tempo.';
COMMENT ON TABLE public.places_api_usage IS 'Consumo mensal da API de Places por faixa de preco e o custo estimado em dolar.';

-- -------------------------------------------------------- API publica e BI
COMMENT ON TABLE public.api_keys IS 'Chave da API publica: prefixo visivel, hash do segredo, escopos, validade e ultimo uso.';
COMMENT ON TABLE public.api_request_logs IS 'Registro de cada chamada a API publica (rota, status, duracao, IP e mensagem de erro interna) para auditoria e cobranca.';
COMMENT ON TABLE public.api_rate_limits IS 'Contagem de chamadas por chave de API dentro da janela de tempo, para aplicar o teto.';
COMMENT ON TABLE public.api_org_rate_limits IS 'Contagem de chamadas por organizacao dentro da janela de tempo, somando todas as chaves.';
COMMENT ON TABLE public.api_latency_snapshots IS 'Foto periodica do desempenho da API por rota (requisicoes, erros, p50/p95/p99).';
COMMENT ON TABLE public.api_latency_alert_settings IS 'Limite de p95 e de taxa de erro a partir do qual a API dispara alerta, com carencia entre avisos.';
COMMENT ON TABLE public.api_latency_alert_history IS 'Alertas de lentidao da API ja disparados, com os numeros do momento e quem foi avisado.';
COMMENT ON TABLE public.webhooks IS 'Webhook cadastrado pelo cliente: URL, segredo de assinatura, eventos assinados e totais de envio.';
COMMENT ON TABLE public.webhook_deliveries IS 'Cada tentativa de entrega de webhook: payload, status HTTP, erro, tentativas e proxima tentativa.';
COMMENT ON TABLE public.dashboard_layouts IS 'Arranjo de widgets que cada pessoa salvou para um painel.';
COMMENT ON TABLE public.scheduled_reports IS 'Relatorio recorrente por e-mail: metrica, frequencia, horario, filtros e destinatarios.';
COMMENT ON TABLE public.scheduled_report_runs IS 'Cada envio de relatorio agendado: periodo coberto, estado, quantos destinatarios e o erro quando falhou.';

-- ------------------------------------------- Observabilidade e manutencao
COMMENT ON TABLE public.audit_logs IS 'Trilha de auditoria: quem mudou o que, com o antes e o depois. So insere — nao aceita alteracao nem exclusao.';
COMMENT ON TABLE public.notifications IS 'Aviso dentro do produto para uma pessoa (tipo, titulo, mensagem e se ja foi lido).';
COMMENT ON TABLE public.incidents IS 'Incidente publicado na pagina de status: impacto, componentes afetados, estado e post-mortem.';
COMMENT ON TABLE public.changelog_entries IS 'Novidades do produto publicadas para os usuarios (titulo, texto, categoria e versao).';
COMMENT ON TABLE public.feature_flags IS 'Chave de funcionalidade ligada ou desligada, por organizacao, com a configuracao extra de cada uma.';
COMMENT ON TABLE public.circuit_breakers IS 'Estado do disjuntor de cada servico externo: aberto, fechado ou em teste, com contagem de falhas e quando reabre.';
COMMENT ON TABLE public.circuit_breaker_alert_settings IS 'A partir de quantas falhas o disjuntor avisa, e a carencia entre avisos.';
COMMENT ON TABLE public.circuit_breaker_alert_history IS 'Alertas de disjuntor ja disparados, com servico, estado e motivo.';
COMMENT ON TABLE public.db_health_snapshots IS 'Foto periodica da saude do banco: conexoes, tamanho, commits, rollbacks, deadlocks e taxa de cache.';
COMMENT ON TABLE public.pg_net_health_snapshots IS 'Foto periodica das chamadas HTTP feitas de dentro do banco (pg_net): volume, erros, latencia e fila.';
COMMENT ON TABLE public.dlq_health_snapshots IS 'Foto periodica de cada fila de erros: total, pendentes, reprocessados e idade do item mais antigo.';
COMMENT ON TABLE public.dlq_alert_settings IS 'Quantos itens pendentes na fila de erros disparam alerta, por tipo de fila, com carencia.';
COMMENT ON TABLE public.dlq_alert_history IS 'Alertas de fila de erros ja disparados, com os numeros do momento.';
COMMENT ON TABLE public.sla_snapshots IS 'Foto periodica do cumprimento de prazo por fila: amostra, violacoes e percentis de espera.';
COMMENT ON TABLE public.sla_alert_settings IS 'Percentual de violacao de prazo que dispara alerta, a janela observada e a amostra minima.';
COMMENT ON TABLE public.sla_alert_history IS 'Alertas de prazo ja disparados, com taxa de violacao e percentis do momento.';
COMMENT ON TABLE public.sla_autotune_runs IS 'Cada ajuste automatico de prazo de fila: valor antigo, novo, se foi aplicado e o motivo.';
COMMENT ON TABLE public.queue_sla_defaults IS 'Prazo padrao de cada tipo de fila e se ele pode ser ajustado automaticamente.';
COMMENT ON TABLE public.queue_sla_history IS 'Historico de mudanca do prazo de cada fila, com quem mudou e de onde veio a mudanca.';
COMMENT ON TABLE public.retry_policy_advisories IS 'Sugestao de nova politica de retentativa calculada a partir do historico, com a taxa de sucesso esperada e a confianca.';
COMMENT ON TABLE public.org_retry_policies IS 'Politica de retentativa em vigor na organizacao e de qual sugestao ela veio.';
COMMENT ON TABLE public.partition_policies IS 'Regra que diz a partir de quantas linhas ou bytes uma tabela deveria ser particionada.';
COMMENT ON TABLE public.partition_advisories IS 'Aviso gerado quando uma tabela passou do limite da regra de particionamento, com a recomendacao e o aceite.';
COMMENT ON TABLE public.reaper_alert_settings IS 'Quando o limpador de tarefas travadas deve alertar: minimo de itens mortos por rodada e horas sem rodar.';
COMMENT ON TABLE public.reaper_alert_history IS 'Alertas do limpador de tarefas travadas ja disparados, com o que foi encontrado.';
COMMENT ON TABLE public.qa_reaper_runs IS 'Cada rodada do limpador: quantas tarefas voltaram para a fila e quantas foram dadas como mortas, por tipo de fila.';
COMMENT ON TABLE public.qa_test_runs IS 'Resultado de uma rodada de testes registrada pelo CI: quantidade, falhas, cobertura e o commit.';
COMMENT ON TABLE public.vault_cookie_snapshots IS 'Foto periodica da validade dos cookies/segredos guardados no cofre, por servico.';
COMMENT ON TABLE public.vault_cookie_alert_history IS 'Alertas de cookie/segredo proximo do vencimento ja disparados, com a severidade.';
COMMENT ON TABLE public.oauth_sandbox_snapshots IS 'Teste de configuracao OAuth de um provedor: escopos, URL de retorno e avisos encontrados, sem tocar na configuracao real.';
COMMENT ON TABLE public.org_violation_alert_settings IS 'A partir de quantas tentativas de acesso fora da organizacao o alerta de violacao dispara.';

-- ------------------------------------------------------ Seguranca e LGPD
COMMENT ON TABLE public.auth_rate_limits IS 'Tentativas de entrada por identificador, com bloqueio temporario depois de erros seguidos.';
COMMENT ON TABLE public.ip_allowlist IS 'Faixas de IP (CIDR) liberadas para a organizacao quando o bloqueio por IP esta ligado.';
COMMENT ON TABLE public.data_subject_requests IS 'Pedido de titular de dados (acesso, portabilidade ou exclusao) com prazo legal, estado e quem atendeu.';
COMMENT ON TABLE public.satisfaction_responses IS 'Resposta de pesquisa de satisfacao (nota e comentario), com o token de uso unico do convite.';
COMMENT ON TABLE public.pii_redaction_rules IS 'Quais categorias de dado pessoal devem ser mascaradas ou removidas, por organizacao.';

-- ------------------------------------------------------------------- Visoes
-- As cinco visoes de `public` tambem estavam sem descricao.
COMMENT ON VIEW public.email_template_stats IS 'Resumo de uso dos modelos de e-mail por categoria: quantos existem, quantos foram usados, total de usos e o ultimo uso.';
COMMENT ON VIEW public.oracle_v2_health IS 'Saude do Oraculo nas ultimas 24h por fonte: eventos, erros, sucessos, taxa de sucesso e o ultimo evento.';
COMMENT ON VIEW public.sales_goals_detailed IS 'Meta de vendas com o realizado ja calculado: alvo, atingido, percentual e o nome do responsavel.';
COMMENT ON VIEW public.v_lusha_cache_stats IS 'Aproveitamento do cache do Oraculo: contatos com e-mail e telefone, acertos de cache, pendentes, erros e idade media dos dados.';
COMMENT ON VIEW public.v_lux_enrichment_health IS 'Saude do enriquecimento de contatos: enriquecidos, pendentes, com erro, duplicados e taxa de preenchimento de e-mail e telefone.';

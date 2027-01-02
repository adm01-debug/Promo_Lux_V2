# Tabelas

Um arquivo por tabela em `tables/<schema>/<tabela>.md` (colunas, constraints, índices, RLS/policies, triggers, grants). Métricas de volume em `stats.md`.

| tabela | tipo | RLS | policies | colunas | realtime | comentário |
|---|---|---|---|---|---|---|
| [_mcp_audit_test.t1](tables/mcp_audit_test/t1.md) | table | não | 0 | 4 | não |  |
| [_v3_audit.main](tables/v3_audit/main.md) | table | não | 0 | 4 | não | It's the v3 audit table — safe to delete |
| [public.account_deletion_requests](tables/public/account_deletion_requests.md) | table | sim | 2 | 12 | não | Etapa 152: pedido de eliminacao de conta aberto pelo proprio titular. Nao apaga dado nenhum; abre o prazo de 30 dias e espelha pedidos DSAR de erasure. |
| [public.agent_chat_messages](tables/public/agent_chat_messages.md) | table | sim | 3 | 6 | não | Conversa do assistente de IA dentro do produto: pergunta e resposta, por usuario e organizacao. |
| [public.api_keys](tables/public/api_keys.md) | table | sim | 6 | 13 | não | Chave da API publica: prefixo visivel, hash do segredo, escopos, validade e ultimo uso. |
| [public.api_latency_alert_history](tables/public/api_latency_alert_history.md) | table | sim | 1 | 11 | não | Alertas de lentidao da API ja disparados, com os numeros do momento e quem foi avisado. |
| [public.api_latency_alert_settings](tables/public/api_latency_alert_settings.md) | table | sim | 7 | 7 | não | Limite de p95 e de taxa de erro a partir do qual a API dispara alerta, com carencia entre avisos. |
| [public.api_latency_snapshots](tables/public/api_latency_snapshots.md) | table | sim | 1 | 10 | não | Foto periodica do desempenho da API por rota (requisicoes, erros, p50/p95/p99). |
| [public.api_org_rate_limits](tables/public/api_org_rate_limits.md) | table | sim | 1 | 6 | não | Contagem de chamadas por organizacao dentro da janela de tempo, somando todas as chaves. |
| [public.api_rate_limits](tables/public/api_rate_limits.md) | table | sim | 2 | 6 | não | Contagem de chamadas por chave de API dentro da janela de tempo, para aplicar o teto. |
| [public.api_request_logs](tables/public/api_request_logs.md) | table | sim | 2 | 16 | não | Registro de cada chamada a API publica (rota, status, duracao, IP e mensagem de erro interna) para auditoria e cobranca. |
| [public.apollo_rate_state](tables/public/apollo_rate_state.md) | table | sim | 1 | 10 | não | Controle de ritmo das chamadas ao Apollo por minuto e por dia, incluindo bloqueio temporario apos erro. |
| [public.apollo_search_cache](tables/public/apollo_search_cache.md) | table | sim | 1 | 8 | não | Cache de busca por dominio no Apollo, com validade e contagem de acertos. |
| [public.arquivo_de_comandos](tables/public/arquivo_de_comandos.md) | table | sim | 1 | 3 | não |  |
| [public.arquivo_de_linhas](tables/public/arquivo_de_linhas.md) | table | sim | 1 | 4 | não |  |
| [public.audit_log_stream_deliveries](tables/public/audit_log_stream_deliveries.md) | table | sim | 1 | 11 | não | Uma linha por entrega do stream (periodo enviado, quantidade, status HTTP e erro). |
| [public.audit_log_streams](tables/public/audit_log_streams.md) | table | sim | 1 | 18 | não | Destinos SIEM por organizacao: URL, formato e filtros do stream de audit log. Segredo cifrado, leitura so admin. |
| [public.audit_logs](tables/public/audit_logs.md) | table | sim | 4 | 11 | não | Trilha de auditoria: quem mudou o que, com o antes e o depois. So insere — nao aceita alteracao nem exclusao. |
| [public.auth_rate_limits](tables/public/auth_rate_limits.md) | table | sim | 1 | 7 | não | Tentativas de entrada por identificador, com bloqueio temporario depois de erros seguidos. |
| [public.automation_alerts](tables/public/automation_alerts.md) | table | sim | 1 | 8 | não | Quem quer ser avisado de qual evento de automacao e por qual canal. |
| [public.automation_execution_logs](tables/public/automation_execution_logs.md) | table | sim | 3 | 25 | sim | Log detalhado das execucoes de automacao: fase, nivel, mensagem e o que originou cada linha. E o que a tela de diagnostico mostra. |
| [public.automation_steps](tables/public/automation_steps.md) | table | sim | 4 | 13 | sim | Passo de uma execucao de automacao ou raspagem, com estado, mensagem e o retorno de cada etapa. |
| [public.bi_embed_tokens](tables/public/bi_embed_tokens.md) | table | sim | 4 | 14 | não | Tokens publicos de BI embutido por organizacao. Somente o hash SHA-256 e guardado; a edge bi-embed troca o token por dados agregados somente-leitura. |
| [public.bulk_imports](tables/public/bulk_imports.md) | table | sim | 3 | 11 | não | Cada importacao de planilha: arquivo, quantas linhas entraram, quantas foram puladas e os erros por linha. |
| [public.campaign_events](tables/public/campaign_events.md) | table | sim | 1 | 10 | não | Evento de rastreio de campanha (abertura, clique, descadastro) com URL, IP e agente, usado para montar as taxas. |
| [public.campaign_meetings](tables/public/campaign_meetings.md) | table | sim | 1 | 6 | não | Uma linha por empresa que virou cliente por campanha. Fonte de campaigns.meetings: garante que o ganho conta uma vez so. |
| [public.campaign_messages](tables/public/campaign_messages.md) | table | sim | 3 | 19 | não | Cada e-mail realmente enviado por uma campanha: passo, conta de envio, provedor, identificadores da mensagem e estado da entrega. |
| [public.campaign_recipients](tables/public/campaign_recipients.md) | table | sim | 4 | 31 | não | Pessoa incluida numa campanha e o estado dela na sequencia: passo atual, aberturas, cliques, resposta e descadastro. |
| [public.campaign_replies](tables/public/campaign_replies.md) | table | sim | 1 | 17 | não | Resposta recebida em uma campanha (remetente, assunto, trecho e corpo), ligada ao destinatario e a mensagem original. |
| [public.campaign_warmup_state](tables/public/campaign_warmup_state.md) | table | sim | 2 | 8 | não | Aquecimento da campanha: em que dia da rampa ela esta e quantos e-mails ja sairam hoje. |
| [public.campaigns](tables/public/campaigns.md) | table | sim | 6 | 31 | não | Campanha de prospeccao por e-mail: sequencia de passos, publico, periodo e os numeros consolidados (enviados, abertos, respondidos, reunioes). |
| [public.changelog_entries](tables/public/changelog_entries.md) | table | sim | 2 | 8 | não | Novidades do produto publicadas para os usuarios (titulo, texto, categoria e versao). |
| [public.circuit_breaker_alert_history](tables/public/circuit_breaker_alert_history.md) | table | sim | 2 | 7 | não | Alertas de disjuntor ja disparados, com servico, estado e motivo. |
| [public.circuit_breaker_alert_settings](tables/public/circuit_breaker_alert_settings.md) | table | sim | 5 | 7 | não | A partir de quantas falhas o disjuntor avisa, e a carencia entre avisos. |
| [public.circuit_breaker_snapshots](tables/public/circuit_breaker_snapshots.md) | table | sim | 2 | 8 | não | Histórico do estado dos disjuntores por serviço externo: fechado, aberto ou meio aberto, quantidade de falhas e limite. Gravado por rotina do servidor e lido no monitoramento pelo administrador da plataforma. |
| [public.circuit_breakers](tables/public/circuit_breakers.md) | table | sim | 1 | 8 | não | Estado do disjuntor de cada servico externo: aberto, fechado ou em teste, com contagem de falhas e quando reabre. |
| [public.client_error_reports](tables/public/client_error_reports.md) | table | sim | 1 | 15 | não | Erros nao tratados que o navegador e as funcoes do servidor (origem edge) reportam. Agrupados por fingerprint, com rastreio da requisicao. |
| [public.cnpj_enrich_cache](tables/public/cnpj_enrich_cache.md) | table | sim | 0 | 7 | não | Cache da consulta por CNPJ por provedor, com validade e contagem de acertos, para nao pagar duas vezes pelo mesmo dado. |
| [public.cnpj_enrich_queue](tables/public/cnpj_enrich_queue.md) | table | sim | 2 | 12 | não | Fila de enriquecimento por CNPJ: estado, tentativas, proxima tentativa e o retorno do provedor. |
| [public.cnpj_enrich_rate_state](tables/public/cnpj_enrich_rate_state.md) | table | sim | 0 | 5 | não | Controle de ritmo das chamadas de CNPJ por provedor (janela e quantidade no periodo). |
| [public.companies](tables/public/companies.md) | table | sim | 6 | 63 | sim | Empresa prospectada: cadastro, contato, dados de enriquecimento, nota IPC e ciclo de vida. E o registro central da prospeccao. |
| [public.company_lifecycle_history](tables/public/company_lifecycle_history.md) | table | sim | 1 | 7 | não | Uma linha por mudanca de estagio de ciclo de vida da empresa. Serve de funil e de trilha de auditoria. |
| [public.company_reviews](tables/public/company_reviews.md) | table | sim | 4 | 12 | não | Avaliacoes publicas da empresa (nota, texto e resposta do dono) trazidas do Google Maps. |
| [public.company_score_history](tables/public/company_score_history.md) | table | sim | 2 | 8 | não | Etapa 098: uma linha por mudanca de ipc_score, para auditar e desfazer recalculo. |
| [public.consent_records](tables/public/consent_records.md) | table | sim | 5 | 12 | não | Log append-only de consentimento por titular e finalidade (H16 / LGPD art. 8º). Estado vigente = evento mais recente; ver view consentimento_atual. |
| [public.cron_http_archive](tables/public/cron_http_archive.md) | table | sim | 0 | 8 | não | Resposta HTTP das edge functions agendadas pelo cron, preservada por 7 dias. O pg_net mantem apenas ~6 h. |
| [public.cron_http_pedidos](tables/public/cron_http_pedidos.md) | table | sim | 0 | 4 | não | E132: numero do pedido HTTP de cada rotina agendada (7 dias), para ligar a resposta a quem pediu. |
| [public.cron_job_esperado](tables/public/cron_job_esperado.md) | table | sim | 0 | 5 | não | Intervalo esperado de cada rotina agendada, para detectar job que parou de rodar (etapa 292). |
| [public.dashboard_layouts](tables/public/dashboard_layouts.md) | table | sim | 5 | 7 | não | Arranjo de widgets que cada pessoa salvou para um painel. |
| [public.data_subject_requests](tables/public/data_subject_requests.md) | table | sim | 6 | 19 | não | Pedido de titular de dados (acesso, portabilidade ou exclusao) com prazo legal, estado e quem atendeu. |
| [public.db_health_snapshots](tables/public/db_health_snapshots.md) | table | sim | 1 | 13 | não | Foto periodica da saude do banco: conexoes, tamanho, commits, rollbacks, deadlocks e taxa de cache. |
| [public.deal_activities](tables/public/deal_activities.md) | table | sim | 4 | 9 | não | Historico de interacoes de uma negociacao (ligacao, reuniao, nota), em ordem de tempo. |
| [public.deal_lost_reasons](tables/public/deal_lost_reasons.md) | table | sim | 4 | 9 | não | Catálogo de motivos de perda por organização (GAPS-ENTERPRISE:83). |
| [public.deal_predictions](tables/public/deal_predictions.md) | table | sim | 5 | 12 | não | Previsao calculada para a negociacao: probabilidade de ganho, data provavel de fechamento, valor ponderado e o que pesou. |
| [public.deal_stages](tables/public/deal_stages.md) | table | sim | 7 | 10 | não | Etapas do funil da organizacao (nome, cor, ordem e probabilidade) usadas no quadro de negociacoes. |
| [public.deal_task_calendar_links](tables/public/deal_task_calendar_links.md) | table | sim | 5 | 11 | não | Vinculo bidirecional entre deal_tasks e o evento no Google Calendar / Outlook. versao_enviada/versao_recebida sao hashes do conteudo empurrado e do conteudo lido, usados para nao sobrescrever dos dois lados ao mesmo tempo. |
| [public.deal_tasks](tables/public/deal_tasks.md) | table | sim | 4 | 17 | não | Tarefa ligada a uma negociacao: titulo, prazo, lembrete, prioridade e conclusao. |
| [public.deals](tables/public/deals.md) | table | sim | 6 | 22 | sim | Negociacao do funil de vendas: valor, etapa, empresa, contato, previsao de fechamento e tags. |
| [public.dlq_alert_history](tables/public/dlq_alert_history.md) | table | sim | 1 | 8 | não | Alertas de fila de erros ja disparados, com os numeros do momento. |
| [public.dlq_alert_settings](tables/public/dlq_alert_settings.md) | table | sim | 7 | 8 | não | Quantos itens pendentes na fila de erros disparam alerta, por tipo de fila, com carencia. |
| [public.dlq_health_snapshots](tables/public/dlq_health_snapshots.md) | table | sim | 1 | 8 | não | Foto periodica de cada fila de erros: total, pendentes, reprocessados e idade do item mais antigo. |
| [public.email_accounts](tables/public/email_accounts.md) | table | sim | 9 | 25 | não | Caixa de e-mail conectada (Gmail/Outlook) usada para enviar e ler respostas: credenciais OAuth, estado da sincronizacao e erros. |
| [public.email_suppressions](tables/public/email_suppressions.md) | table | sim | 5 | 10 | não | Lista de e-mails que nao podem ser abordados (descadastro, retorno invalido, pedido do titular), com motivo e origem. |
| [public.email_sync_log](tables/public/email_sync_log.md) | table | sim | 2 | 17 | não | Histórico das tentativas de sincronização de cada conta de e-mail: resultado, mensagens varridas e gravadas, nova tentativa, necessidade de reconectar, erro e duração. |
| [public.email_templates](tables/public/email_templates.md) | table | sim | 5 | 17 | não | Modelo de e-mail reutilizavel (assunto, corpo, variaveis, sequencia) com contagem de uso e versao. |
| [public.enrichment_provider_pricing](tables/public/enrichment_provider_pricing.md) | table | sim | 6 | 7 | não | D7: preco por chamada de cada provider/capacidade, por organizacao. Base do cost_estimated em enrichment_provider_runs. |
| [public.enrichment_provider_runs](tables/public/enrichment_provider_runs.md) | table | sim | 2 | 15 | não | D7: uma linha por tentativa de provider (hit/miss/error) com custo, latencia e ordem no waterfall. |
| [public.feature_flags](tables/public/feature_flags.md) | table | sim | 4 | 8 | não | Chave de funcionalidade ligada ou desligada, por organizacao, com a configuracao extra de cada uma. |
| [public.health_checks](tables/public/health_checks.md) | table | sim | 1 | 6 | não | Historico de health check do sistema. Escrita: edge function health (service_role). Leitura: apenas usuario autenticado — o papel anon perdeu SELECT na etapa 285 (issue #402); a pagina publica /status usa get_public_status()/get_public_uptime(). |
| [public.idempotency_keys](tables/public/idempotency_keys.md) | table | sim | 2 | 6 | não | Resposta guardada por (user_id, key) para reenvio de gravacao. Usada por public-api (etapa 165) e gmaps-proxy. Sem rotina de expurgo ativa: a funcao cleanup_old_idempotency_keys nao esta ligada a trigger nem a cron. |
| [public.incidents](tables/public/incidents.md) | table | sim | 5 | 15 | não | Incidente publicado na pagina de status: impacto, componentes afetados, estado e post-mortem. |
| [public.indicadores_360_chaves](tables/public/indicadores_360_chaves.md) | table | sim | 0 | 7 | não | Chaves de leitura da porta indicadores-360 (Q70). Uma por consumidor; guarda so o hash sha256. |
| [public.instagram_scrape_dead_letter](tables/public/instagram_scrape_dead_letter.md) | table | sim | 1 | 12 | não | Item da fila do Instagram que esgotou as tentativas, com a classe do erro, para reprocessamento. |
| [public.instagram_scrape_queue](tables/public/instagram_scrape_queue.md) | table | sim | 4 | 20 | não | Fila de raspagem do Instagram (perfil ou publicacao), com reserva do worker e politica de nova tentativa. |
| [public.instagram_scrape_results](tables/public/instagram_scrape_results.md) | table | sim | 1 | 10 | não | Resultado de uma raspagem do Instagram: conteudo normalizado e payload bruto do provedor. |
| [public.intent_signals](tables/public/intent_signals.md) | table | sim | 5 | 11 | não | Sinal de intencao de compra detectado para uma empresa (vaga, noticia, mudanca de time), com tipo e forca. |
| [public.ip_allowlist](tables/public/ip_allowlist.md) | table | sim | 1 | 7 | não | Faixas de IP (CIDR) liberadas para a organizacao quando o bloqueio por IP esta ligado. |
| [public.ipc_config](tables/public/ipc_config.md) | table | sim | 8 | 8 | não | Configuracao do calculo do IPC (perfil de cliente ideal): criterios e pesos. So uma pode estar ativa por organizacao. |
| [public.job_exports](tables/public/job_exports.md) | table | sim | 4 | 11 | não | Pedido de exportacao do resultado de uma raspagem (formato, estado e link do arquivo). |
| [public.lead_score_models](tables/public/lead_score_models.md) | table | sim | 5 | 13 | não | Modelo de lead score treinado por organizacao (I2). Pesos aprendidos da diferenca de media entre empresas com deal ganho e perdido. |
| [public.lead_scores](tables/public/lead_scores.md) | table | sim | 5 | 11 | não | Nota de lead calculada por stakeholder, com a faixa (tier), os sinais que pesaram e a versao do modelo. |
| [public.login_attempts](tables/public/login_attempts.md) | table | sim | 1 | 11 | não | Tentativas de login: quando, e-mail, IP, navegador, meio e resultado (sucesso, falha, bloqueado). O resultado vem das sessoes reais do Auth, nao da tela. |
| [public.lusha_contacts](tables/public/lusha_contacts.md) | table | sim | 5 | 62 | não | Contato devolvido pelo Oraculo (Lusha): nome, cargo, area, e-mail, telefone e o payload bruto do provedor. |
| [public.lusha_credit_usage_log](tables/public/lusha_credit_usage_log.md) | table | sim | 2 | 16 | não | Consumo de creditos do Oraculo por chamada: operacao, creditos cobrados e registros devolvidos. |
| [public.lusha_dm_search_history](tables/public/lusha_dm_search_history.md) | table | sim | 1 | 12 | sim | Historico de busca de decisores por dominio ou LinkedIn, com quantos foram encontrados e quanto demorou. |
| [public.lusha_search_sessions](tables/public/lusha_search_sessions.md) | table | sim | 5 | 29 | não | Cada busca de contatos no Oraculo: o que foi pedido, quantos vieram, quantos foram enriquecidos e o estado da sessao. |
| [public.message_channels](tables/public/message_channels.md) | table | sim | 7 | 13 | não | Credenciais por organizacao para WhatsApp Cloud API e Twilio SMS. Token cifrado, leitura so manager/admin. |
| [public.message_logs](tables/public/message_logs.md) | table | sim | 4 | 14 | não | Um registro por envio externo (WhatsApp/SMS), com status do provedor e chave de idempotencia. |
| [public.mirror_carriers](tables/public/mirror_carriers.md) | table | sim | 1 | 27 | não | Copia somente-leitura de Singu_V2.public.carriers + companies. A edicao continua no Singu. |
| [public.mirror_contacts](tables/public/mirror_contacts.md) | table | sim | 1 | 17 | não | Copia somente-leitura de Singu_V2.public.contacts (so os ligados a fornecedor ou transportadora). |
| [public.mirror_employees](tables/public/mirror_employees.md) | table | sim | 1 | 16 | não | Copia somente-leitura de Departamento_Pessoal_V3.public.colaboradores. Sem CPF e sem salario: dado pessoal sensivel nao sai da origem. |
| [public.mirror_origins](tables/public/mirror_origins.md) | table | sim | 1 | 9 | não | Origens espelhadas no LUX (Singu_V2, Departamento Pessoal V3) e o horario do ultimo sync. last_synced_at so avanca quando o sync termina inteiro: falha no meio nao rebaixa a copia valida. |
| [public.mirror_suppliers](tables/public/mirror_suppliers.md) | table | sim | 1 | 27 | não | Copia somente-leitura de Singu_V2.public.suppliers + companies. A edicao continua no Singu. |
| [public.next_best_actions](tables/public/next_best_actions.md) | table | sim | 5 | 14 | não | Proxima acao sugerida para um negocio ou contato (canal, prioridade e motivo), com registro de quando foi dispensada. |
| [public.notifications](tables/public/notifications.md) | table | sim | 5 | 9 | sim | Aviso dentro do produto para uma pessoa (tipo, titulo, mensagem e se ja foi lido). |
| [public.oauth_sandbox_snapshots](tables/public/oauth_sandbox_snapshots.md) | table | sim | 9 | 15 | não | Teste de configuracao OAuth de um provedor: escopos, URL de retorno e avisos encontrados, sem tocar na configuracao real. |
| [public.oauth_state_nonces](tables/public/oauth_state_nonces.md) | table | sim | 0 | 7 | não | Etapa 164: nonce de uso unico do fluxo OAuth de e-mail (10 min). Apagado no callback; so service_role acessa. |
| [public.oracle_rate_limits](tables/public/oracle_rate_limits.md) | table | sim | 2 | 7 | não | Teto de uso do Oraculo por organizacao e por acao, contado em janelas de tempo. |
| [public.org_credit_budgets](tables/public/org_credit_budgets.md) | table | sim | 2 | 7 | não | Etapa 151: teto mensal de credito pago por organizacao e provedor. Sem linha = sem teto. |
| [public.org_function_rate_limits](tables/public/org_function_rate_limits.md) | table | sim | 1 | 8 | não | Etapa 232: contador de requisicoes por (funcao, escopo, hora) das edge functions pagas. Escrito e lido so pela service_role. |
| [public.org_integrations](tables/public/org_integrations.md) | table | sim | 4 | 8 | não | Integracoes externas por org (HubSpot, Salesforce, Slack, etc.) |
| [public.org_proxies](tables/public/org_proxies.md) | table | sim | 7 | 10 | não | Proxies de saida cadastrados pela organizacao para a raspagem, com contagem de uso. |
| [public.org_retry_policies](tables/public/org_retry_policies.md) | table | sim | 1 | 5 | não | Politica de retentativa em vigor na organizacao e de qual sugestao ela veio. |
| [public.org_scrape_rate_limits](tables/public/org_scrape_rate_limits.md) | table | sim | 5 | 6 | não | Teto de raspagem da organizacao: quantas tarefas ao mesmo tempo e quantas por hora. |
| [public.org_violation_alert_settings](tables/public/org_violation_alert_settings.md) | table | sim | 7 | 7 | não | A partir de quantas tentativas de acesso fora da organizacao o alerta de violacao dispara. |
| [public.org_violation_alerts](tables/public/org_violation_alerts.md) | table | sim | 1 | 11 | não | Alertas de organização que passou do limite de violações de isolamento (OrgMismatchError) numa janela de tempo: quantidade, tabelas mais atingidas e resultado do envio pelo webhook security.org_violation_threshold. |
| [public.organization_invites](tables/public/organization_invites.md) | table | sim | 4 | 11 | não | Convites para entrar na organizacao: token de uso unico, papel oferecido, validade e se foi aceito ou revogado. |
| [public.organization_members](tables/public/organization_members.md) | table | sim | 4 | 9 | não | Vinculo de uma pessoa com uma organizacao e o papel dela (admin, manager, sdr, viewer). E a tabela que todas as politicas de acesso consultam. |
| [public.organizations](tables/public/organizations.md) | table | sim | 4 | 13 | não | Workspace (empresa cliente) que separa todos os dados do produto; guarda dono, apelido na URL, exigencia de MFA, bloqueio por IP e enriquecimento automatico por CNPJ. |
| [public.organizations_deleted_audit](tables/public/organizations_deleted_audit.md) | table | sim | 0 | 9 | não | R1.7: recorte da auditoria de um workspace excluido por excluir_workspace(). audit_logs e append-only e e expurgada para a FK nao travar o DELETE; este arquivo e a trilha que sobra. Leitura apenas por service_role (governanca). |
| [public.partition_advisories](tables/public/partition_advisories.md) | table | sim | 5 | 13 | não | Aviso gerado quando uma tabela passou do limite da regra de particionamento, com a recomendacao e o aceite. |
| [public.partition_policies](tables/public/partition_policies.md) | table | sim | 4 | 10 | não | Regra que diz a partir de quantas linhas ou bytes uma tabela deveria ser particionada. |
| [public.pg_net_health_snapshots](tables/public/pg_net_health_snapshots.md) | table | sim | 1 | 9 | não | Foto periodica das chamadas HTTP feitas de dentro do banco (pg_net): volume, erros, latencia e fila. |
| [public.pii_redaction_rules](tables/public/pii_redaction_rules.md) | table | sim | 4 | 7 | não | Quais categorias de dado pessoal devem ser mascaradas ou removidas, por organizacao. |
| [public.places_api_usage](tables/public/places_api_usage.md) | table | sim | 1 | 10 | não | Consumo mensal da API de Places por faixa de preco e o custo estimado em dolar. |
| [public.plans](tables/public/plans.md) | table | sim | 2 | 8 | não | Catalogo de planos comerciais. Hoje so o teto de API por hora e aplicado. |
| [public.profiles](tables/public/profiles.md) | table | sim | 4 | 8 | não | Dados do usuario que nao ficam no `auth.users`: nome exibido, avatar, tema escolhido, preferencias de notificacao e se concluiu o onboarding. |
| [public.public_api_event_stream](tables/public/public_api_event_stream.md) | table | sim | 1 | 10 | não | G5: events de audit_logs com ordem total (seq) para o trigger de polling do Zapier. |
| [public.push_subscriptions](tables/public/push_subscriptions.md) | table | sim | 4 | 9 | não | Assinaturas Web Push (PWA) por navegador e usuario. Escrita so pelo proprio dono da assinatura; envio pela edge push-send com service_role. |
| [public.qa_ingest_tokens](tables/public/qa_ingest_tokens.md) | table | sim | 0 | 7 | não | Tokens de ingestao do pipeline de QA (somente hash SHA-256). Sem policies de RLS: acesso exclusivo da edge function qa-ingest-run via service_role. |
| [public.qa_reaper_runs](tables/public/qa_reaper_runs.md) | table | sim | 2 | 15 | não | Cada rodada do limpador: quantas tarefas voltaram para a fila e quantas foram dadas como mortas, por tipo de fila. |
| [public.qa_test_runs](tables/public/qa_test_runs.md) | table | sim | 2 | 15 | não | Resultado de uma rodada de testes registrada pelo CI: quantidade, falhas, cobertura e o commit. |
| [public.queue_sla_defaults](tables/public/queue_sla_defaults.md) | table | sim | 8 | 7 | não | Prazo padrao de cada tipo de fila e se ele pode ser ajustado automaticamente. |
| [public.queue_sla_history](tables/public/queue_sla_history.md) | table | sim | 1 | 7 | não | Historico de mudanca do prazo de cada fila, com quem mudou e de onde veio a mudanca. |
| [public.reaper_alert_history](tables/public/reaper_alert_history.md) | table | sim | 2 | 10 | não | Alertas do limpador de tarefas travadas ja disparados, com o que foi encontrado. |
| [public.reaper_alert_settings](tables/public/reaper_alert_settings.md) | table | sim | 6 | 9 | não | Quando o limpador de tarefas travadas deve alertar: minimo de itens mortos por rodada e horas sem rodar. |
| [public.retry_policy_advisories](tables/public/retry_policy_advisories.md) | table | sim | 1 | 20 | não | Sugestao de nova politica de retentativa calculada a partir do historico, com a taxa de sucesso esperada e a confianca. |
| [public.robots_cache](tables/public/robots_cache.md) | table | sim | 2 | 5 | não | Cache do robots.txt por host, com validade, para respeitar o que cada site permite raspar. |
| [public.role_permissions](tables/public/role_permissions.md) | table | sim | 5 | 11 | não | Matriz de permissoes por papel e recurso (ver, criar, alterar, excluir, gerenciar). O menu, a tela e o banco leem daqui. |
| [public.sales_goals](tables/public/sales_goals.md) | table | sim | 4 | 11 | não | Metas e cotas por membro (GAPS-ENTERPRISE:147). |
| [public.satisfaction_responses](tables/public/satisfaction_responses.md) | table | sim | 3 | 12 | não | Resposta de pesquisa de satisfacao (nota e comentario), com o token de uso unico do convite. |
| [public.satisfaction_surveys](tables/public/satisfaction_surveys.md) | table | sim | 4 | 10 | não | Pesquisas de NPS/CSAT por organizacao (GAPS-ENTERPRISE). |
| [public.scheduled_report_runs](tables/public/scheduled_report_runs.md) | table | sim | 2 | 10 | não | Cada envio de relatorio agendado: periodo coberto, estado, quantos destinatarios e o erro quando falhou. |
| [public.scheduled_reports](tables/public/scheduled_reports.md) | table | sim | 4 | 16 | não | Relatorios agendados por usuario. Escrita exige ser membro da organizacao indicada (A-003): o envio roda com service_role e usa organization_id desta linha para somar os numeros. |
| [public.scrape_dead_letter](tables/public/scrape_dead_letter.md) | table | sim | 1 | 12 | sim | Item de raspagem que falhou ate o limite de tentativas; fica aqui para reprocessamento manual. |
| [public.scrape_jobs](tables/public/scrape_jobs.md) | table | sim | 5 | 18 | sim | Tarefa de raspagem pedida pelo usuario (Google Maps e afins): configuracao, estado, quantidade de resultados e erro. |
| [public.scrape_queue](tables/public/scrape_queue.md) | table | sim | 1 | 20 | sim | Fila de trabalho da raspagem: payload, tentativas, proxima tentativa, reserva do worker e prioridade. |
| [public.scrape_results](tables/public/scrape_results.md) | table | sim | 6 | 8 | sim | Resultado bruto de uma raspagem, ligado a tarefa e a empresa criada, com a marca de ja processado. |
| [public.scrape_worker_state](tables/public/scrape_worker_state.md) | table | sim | 2 | 6 | não | Estado de cada worker de fila: quando pode rodar de novo, tamanho do ultimo lote e quantos lotes vieram vazios. |
| [public.sla_alert_history](tables/public/sla_alert_history.md) | table | sim | 1 | 9 | não | Alertas de prazo ja disparados, com taxa de violacao e percentis do momento. |
| [public.sla_alert_settings](tables/public/sla_alert_settings.md) | table | sim | 7 | 8 | não | Percentual de violacao de prazo que dispara alerta, a janela observada e a amostra minima. |
| [public.sla_autotune_runs](tables/public/sla_autotune_runs.md) | table | sim | 1 | 7 | não | Cada ajuste automatico de prazo de fila: valor antigo, novo, se foi aplicado e o motivo. |
| [public.sla_snapshots](tables/public/sla_snapshots.md) | table | sim | 2 | 13 | não | Foto periodica do cumprimento de prazo por fila: amostra, violacoes e percentis de espera. |
| [public.stakeholders](tables/public/stakeholders.md) | table | sim | 5 | 22 | não | Pessoa de contato dentro de uma empresa prospectada (cargo, area, senioridade, e-mail, telefone, LinkedIn). |
| [public.team_members](tables/public/team_members.md) | table | sim | 6 | 5 | não | Membros de um time (public.teams). Usado por pode_ver_registro para visibilidade = team. |
| [public.teams](tables/public/teams.md) | table | sim | 7 | 6 | não | Times dentro de uma organização; base do compartilhamento com visibilidade = team (gap A4). |
| [public.user_roles](tables/public/user_roles.md) | table | sim | 2 | 3 | não | Papel GLOBAL da pessoa na plataforma (nao o da organizacao). Fonte de `has_role`, usada nas telas de administracao do produto. |
| [public.vault_cookie_alert_history](tables/public/vault_cookie_alert_history.md) | table | sim | 1 | 6 | não | Alertas de cookie/segredo proximo do vencimento ja disparados, com a severidade. |
| [public.vault_cookie_snapshots](tables/public/vault_cookie_snapshots.md) | table | sim | 1 | 9 | não | Foto periodica da validade dos cookies/segredos guardados no cofre, por servico. |
| [public.warmup_profiles](tables/public/warmup_profiles.md) | table | sim | 8 | 12 | não | Regra de aquecimento da organizacao: quantos e-mails por dia no inicio, incremento, teto, dias da semana e janela de envio. |
| [public.web_scrape_dead_letter](tables/public/web_scrape_dead_letter.md) | table | sim | 1 | 13 | não | Tarefa de leitura de pagina que falhou ate o limite, com motivo, para reprocessamento. |
| [public.web_scrape_queue](tables/public/web_scrape_queue.md) | table | sim | 1 | 23 | não | Fila de leitura de paginas da web: URL, formatos pedidos, esquema de extracao e limites por tarefa. |
| [public.web_scrape_results](tables/public/web_scrape_results.md) | table | sim | 1 | 20 | não | Conteudo extraido de uma pagina (titulo, descricao, markdown, links e JSON extraido) com o status HTTP da coleta. |
| [public.webhook_deliveries](tables/public/webhook_deliveries.md) | table | sim | 6 | 14 | não | Cada tentativa de entrega de webhook: payload, status HTTP, erro, tentativas e proxima tentativa. |
| [public.webhooks](tables/public/webhooks.md) | table | sim | 6 | 15 | não | Webhook cadastrado pelo cliente: URL, segredo de assinatura, eventos assinados e totais de envio. |
| [public.workflow_run_events](tables/public/workflow_run_events.md) | table | sim | 2 | 8 | não | Linha do tempo de uma execucao (inicio, pausa, retomada, fim), com chave de deduplicacao para nao repetir evento. |
| [public.workflow_runs](tables/public/workflow_runs.md) | table | sim | 6 | 22 | não | Cada execucao de uma automacao: estado, passo atual, resultados, erro e os campos de pausa (`waiting_until`, `paused_*`) usados pela espera entre passos. |
| [public.workflows](tables/public/workflows.md) | table | sim | 6 | 15 | sim | Automacao montada no editor: a sequencia de passos, a configuracao e o resumo dos resultados (leads processados e qualificados). |

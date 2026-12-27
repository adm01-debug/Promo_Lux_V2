# 11 · GLOSSÁRIO, DADOS DE REFERÊNCIA E LACUNAS

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `f8943effda` · branch `main` · 2026-12-27 13:44 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Glossário do domínio (entidades do sistema)

| Termo | Significado / valores | Tamanho | Origem |
|---|---|---|---|
| `account_deletion_requests` | Etapa 152: pedido de eliminacao de conta aberto pelo proprio titular. Nao apaga dado nenhum; abre o prazo de 30 dias e espelha pedidos DSAR de erasure. | 12 colunas | migration |
| `agent_chat_messages` | Conversa do assistente de IA dentro do produto: pergunta e resposta, por usuario e organizacao. | 6 colunas | migration |
| `api_keys` | Chave da API publica: prefixo visivel, hash do segredo, escopos, validade e ultimo uso. | 12 colunas | migration |
| `api_latency_alert_history` | Alertas de lentidao da API ja disparados, com os numeros do momento e quem foi avisado. | 11 colunas | migration |
| `api_latency_alert_settings` | Limite de p95 e de taxa de erro a partir do qual a API dispara alerta, com carencia entre avisos. | 7 colunas | migration |
| `api_latency_snapshots` | Foto periodica do desempenho da API por rota (requisicoes, erros, p50/p95/p99). | 10 colunas | migration |
| `api_org_rate_limits` | Contagem de chamadas por organizacao dentro da janela de tempo, somando todas as chaves. | 6 colunas | migration |
| `api_rate_limits` | Contagem de chamadas por chave de API dentro da janela de tempo, para aplicar o teto. | 6 colunas | migration |
| `api_request_logs` | Registro de cada chamada a API publica (rota, status, duracao, IP e mensagem de erro interna) para auditoria e cobranca. | 15 colunas | migration |
| `apollo_rate_state` | Controle de ritmo das chamadas ao Apollo por minuto e por dia, incluindo bloqueio temporario apos erro. | 10 colunas | migration |
| `apollo_search_cache` | Cache de busca por dominio no Apollo, com validade e contagem de acertos. | 8 colunas | migration |
| `audit_log_stream_deliveries` | Uma linha por entrega do stream (periodo enviado, quantidade, status HTTP e erro). | 11 colunas | migration |
| `audit_log_streams` | Destinos SIEM por organizacao: URL, formato e filtros do stream de audit log. Segredo cifrado, leitura so admin. | 18 colunas | migration |
| `audit_logs` | Trilha de auditoria: quem mudou o que, com o antes e o depois. So insere — nao aceita alteracao nem exclusao. | 12 colunas | migration |
| `auth_rate_limits` | Tentativas de entrada por identificador, com bloqueio temporario depois de erros seguidos. | 7 colunas | migration |
| `automation_alerts` | Quem quer ser avisado de qual evento de automacao e por qual canal. | 8 colunas | migration |
| `automation_execution_logs` | Log detalhado das execucoes de automacao: fase, nivel, mensagem e o que originou cada linha. E o que a tela de diagnostico mostra. | 25 colunas | migration |
| `automation_steps` | Passo de uma execucao de automacao ou raspagem, com estado, mensagem e o retorno de cada etapa. | 13 colunas | migration |
| `bi_embed_tokens` | Tokens publicos de BI embutido por organizacao. Somente o hash SHA-256 e guardado; a edge bi-embed troca o token por dados agregados somente-leitura. | 14 colunas | migration |
| `bulk_imports` | Cada importacao de planilha: arquivo, quantas linhas entraram, quantas foram puladas e os erros por linha. | 11 colunas | migration |
| `campaign_events` | Evento de rastreio de campanha (abertura, clique, descadastro) com URL, IP e agente, usado para montar as taxas. | 10 colunas | migration |
| `campaign_meetings` | Uma linha por empresa que virou cliente por campanha. Fonte de campaigns.meetings: garante que o ganho conta uma vez so. | 6 colunas | migration |
| `campaign_messages` | Cada e-mail realmente enviado por uma campanha: passo, conta de envio, provedor, identificadores da mensagem e estado da entrega. | 19 colunas | migration |
| `campaign_recipients` | Pessoa incluida numa campanha e o estado dela na sequencia: passo atual, aberturas, cliques, resposta e descadastro. | 31 colunas | migration |
| `campaign_replies` | Resposta recebida em uma campanha (remetente, assunto, trecho e corpo), ligada ao destinatario e a mensagem original. | 17 colunas | migration |
| `campaign_warmup_state` | Aquecimento da campanha: em que dia da rampa ela esta e quantos e-mails ja sairam hoje. | 8 colunas | migration |
| `campaigns` | Campanha de prospeccao por e-mail: sequencia de passos, publico, periodo e os numeros consolidados (enviados, abertos, respondidos, reunioes). | 31 colunas | migration |
| `changelog_entries` | Novidades do produto publicadas para os usuarios (titulo, texto, categoria e versao). | 8 colunas | migration |
| `circuit_breaker_alert_history` | Alertas de disjuntor ja disparados, com servico, estado e motivo. | 7 colunas | migration |
| `circuit_breaker_alert_settings` | A partir de quantas falhas o disjuntor avisa, e a carencia entre avisos. | 7 colunas | migration |
| `circuit_breaker_snapshots` | Telemetria append-only. Índices secundários removidos em 2026-07-21 por 0 uso (idx_scan=0). Recriar quando dashboard de histórico for implementado. | 8 colunas | migration |
| `circuit_breakers` | Estado do disjuntor de cada servico externo: aberto, fechado ou em teste, com contagem de falhas e quando reabre. | 8 colunas | migration |
| `client_error_reports` | Etapa 291: erros nao tratados do navegador. Escrita so pela edge error-report (service_role); leitura so service_role. | 12 colunas | migration |
| `cnpj_enrich_cache` | Cache da consulta por CNPJ por provedor, com validade e contagem de acertos, para nao pagar duas vezes pelo mesmo dado. | 7 colunas | migration |
| `cnpj_enrich_queue` | Fila de enriquecimento por CNPJ: estado, tentativas, proxima tentativa e o retorno do provedor. | 12 colunas | migration |
| `cnpj_enrich_rate_state` | Controle de ritmo das chamadas de CNPJ por provedor (janela e quantidade no periodo). | 5 colunas | migration |
| `companies` | Empresa prospectada: cadastro, contato, dados de enriquecimento, nota IPC e ciclo de vida. E o registro central da prospeccao. | 61 colunas | migration |
| `company_lifecycle_history` | Uma linha por mudanca de estagio de ciclo de vida da empresa. Serve de funil e de trilha de auditoria. | 7 colunas | migration |
| `company_reviews` | Avaliacoes publicas da empresa (nota, texto e resposta do dono) trazidas do Google Maps. | 12 colunas | migration |
| `company_score_history` | Etapa 098: uma linha por mudanca de ipc_score, para auditar e desfazer recalculo. | 8 colunas | migration |
| `consent_records` | Log append-only de consentimento por titular e finalidade (H16 / LGPD art. 8º). Estado vigente = evento mais recente; ver view consentimento_atual. | 12 colunas | migration |
| `consentimento_atual` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | types.ts |
| `cron_http_archive` | Resposta HTTP das edge functions agendadas pelo cron, preservada por 7 dias. O pg_net mantem apenas ~6 h. | 8 colunas | migration |
| `cron_job_esperado` | Intervalo esperado de cada rotina agendada, para detectar job que parou de rodar (etapa 292). | 5 colunas | migration |
| `dashboard_layouts` | Arranjo de widgets que cada pessoa salvou para um painel. | 7 colunas | migration |
| `data_subject_requests` | Pedido de titular de dados (acesso, portabilidade ou exclusao) com prazo legal, estado e quem atendeu. | 19 colunas | migration |
| `db_health_snapshots` | Foto periodica da saude do banco: conexoes, tamanho, commits, rollbacks, deadlocks e taxa de cache. | 13 colunas | migration |
| `deal_activities` | Historico de interacoes de uma negociacao (ligacao, reuniao, nota), em ordem de tempo. | 9 colunas | migration |
| `deal_lost_reason_stats` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | types.ts |
| `deal_lost_reasons` | Catálogo de motivos de perda por organização (GAPS-ENTERPRISE:83). | 9 colunas | migration |
| `deal_predictions` | Previsao calculada para a negociacao: probabilidade de ganho, data provavel de fechamento, valor ponderado e o que pesou. | 12 colunas | migration |
| `deal_stages` | Etapas do funil da organizacao (nome, cor, ordem e probabilidade) usadas no quadro de negociacoes. | 10 colunas | migration |
| `deal_task_calendar_links` | Vinculo bidirecional entre deal_tasks e o evento no Google Calendar / Outlook. versao_enviada/versao_recebida sao hashes do conteudo empurrado e do conteudo lido, usados para nao sobrescrever dos dois lados ao mesmo tempo. | 11 colunas | migration |
| `deal_tasks` | Tarefa ligada a uma negociacao: titulo, prazo, lembrete, prioridade e conclusao. | 17 colunas | migration |
| `deals` | Negociacao do funil de vendas: valor, etapa, empresa, contato, previsao de fechamento e tags. | 22 colunas | migration |
| `dlq_alert_history` | Alertas de fila de erros ja disparados, com os numeros do momento. | 8 colunas | migration |
| `dlq_alert_settings` | Quantos itens pendentes na fila de erros disparam alerta, por tipo de fila, com carencia. | 8 colunas | migration |
| `dlq_health_snapshots` | Foto periodica de cada fila de erros: total, pendentes, reprocessados e idade do item mais antigo. | 8 colunas | migration |
| `email_accounts` | Caixa de e-mail conectada (Gmail/Outlook) usada para enviar e ler respostas: credenciais OAuth, estado da sincronizacao e erros. | 25 colunas | migration |
| `email_suppressions` | Lista de e-mails que nao podem ser abordados (descadastro, retorno invalido, pedido do titular), com motivo e origem. | 10 colunas | migration |
| `email_sync_log` | Histórico de tentativas de polling/sincronização por conta de e-mail | 17 colunas | migration |
| `email_template_stats` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | types.ts |
| `email_templates` | Modelo de e-mail reutilizavel (assunto, corpo, variaveis, sequencia) com contagem de uso e versao. | 17 colunas | migration |
| `enrichment_provider_pricing` | D7: preco por chamada de cada provider/capacidade, por organizacao. Base do cost_estimated em enrichment_provider_runs. | 7 colunas | migration |
| `enrichment_provider_runs` | D7: uma linha por tentativa de provider (hit/miss/error) com custo, latencia e ordem no waterfall. | 15 colunas | migration |
| `feature_flags` | Chave de funcionalidade ligada ou desligada, por organizacao, com a configuracao extra de cada uma. | 10 colunas | migration |
| `health_checks` | Historico de health check do sistema. Escrita: edge function health (service_role). Leitura: apenas usuario autenticado — o papel anon perdeu SELECT na etapa 285 (issue #402); a pagina publica /status usa get_public_status()/get_public_uptime(). | 6 colunas | migration |
| `idempotency_keys` | Resposta guardada por (user_id, key) para reenvio de gravacao. Usada por public-api (etapa 165) e gmaps-proxy. Sem rotina de expurgo ativa: a funcao cleanup_old_idempotency_keys nao esta ligada a trigger nem a cron. | 7 colunas | migration |
| `incidents` | Incidente publicado na pagina de status: impacto, componentes afetados, estado e post-mortem. | 15 colunas | migration |
| `instagram_scrape_dead_letter` | Item da fila do Instagram que esgotou as tentativas, com a classe do erro, para reprocessamento. | 12 colunas | migration |
| `instagram_scrape_queue` | Fila de raspagem do Instagram (perfil ou publicacao), com reserva do worker e politica de nova tentativa. | 20 colunas | migration |
| `instagram_scrape_results` | Resultado de uma raspagem do Instagram: conteudo normalizado e payload bruto do provedor. | 10 colunas | migration |
| `intent_signals` | Sinal de intencao de compra detectado para uma empresa (vaga, noticia, mudanca de time), com tipo e forca. | 11 colunas | migration |
| `ip_allowlist` | Faixas de IP (CIDR) liberadas para a organizacao quando o bloqueio por IP esta ligado. | 7 colunas | migration |
| `ipc_config` | Configuracao do calculo do IPC (perfil de cliente ideal): criterios e pesos. So uma pode estar ativa por organizacao. | 8 colunas | migration |
| `job_exports` | Pedido de exportacao do resultado de uma raspagem (formato, estado e link do arquivo). | 8 colunas | migration |
| `lead_score_models` | Modelo de lead score treinado por organizacao (I2). Pesos aprendidos da diferenca de media entre empresas com deal ganho e perdido. | 13 colunas | migration |
| `lead_scores` | Nota de lead calculada por stakeholder, com a faixa (tier), os sinais que pesaram e a versao do modelo. | 11 colunas | migration |
| `login_attempts` | Tentativas de login: quando, e-mail, IP, navegador, meio e resultado (sucesso, falha, bloqueado). O resultado vem das sessoes reais do Auth, nao da tela. | 11 colunas | migration |
| `lusha_contacts` | Contato devolvido pelo Oraculo (Lusha): nome, cargo, area, e-mail, telefone e o payload bruto do provedor. | 60 colunas | migration |
| `lusha_credit_usage_log` | Consumo de creditos do Oraculo por chamada: operacao, creditos cobrados e registros devolvidos. | 16 colunas | migration |
| `lusha_dm_search_history` | Historico de busca de decisores por dominio ou LinkedIn, com quantos foram encontrados e quanto demorou. | 12 colunas | migration |
| `lusha_search_sessions` | Cada busca de contatos no Oraculo: o que foi pedido, quantos vieram, quantos foram enriquecidos e o estado da sessao. | 29 colunas | migration |
| `message_channels` | Credenciais por organizacao para WhatsApp Cloud API e Twilio SMS. Token cifrado, leitura so manager/admin. | 13 colunas | migration |
| `message_logs` | Um registro por envio externo (WhatsApp/SMS), com status do provedor e chave de idempotencia. | 14 colunas | migration |
| `mirror_carriers` | Copia somente-leitura de Singu_V2.public.carriers + companies. A edicao continua no Singu. | 27 colunas | migration |
| `mirror_contacts` | Copia somente-leitura de Singu_V2.public.contacts (so os ligados a fornecedor ou transportadora). | 17 colunas | migration |
| `mirror_employees` | Copia somente-leitura de Departamento_Pessoal_V3.public.colaboradores. Sem CPF e sem salario: dado pessoal sensivel nao sai da origem. | 16 colunas | migration |
| `mirror_origins` | Origens espelhadas no LUX (Singu_V2, Departamento Pessoal V3) e o horario do ultimo sync. last_synced_at so avanca quando o sync termina inteiro: falha no meio nao rebaixa a copia valida. | 9 colunas | migration |
| `mirror_suppliers` | Copia somente-leitura de Singu_V2.public.suppliers + companies. A edicao continua no Singu. | 27 colunas | migration |
| `next_best_actions` | Proxima acao sugerida para um negocio ou contato (canal, prioridade e motivo), com registro de quando foi dispensada. | 14 colunas | migration |
| `notifications` | Aviso dentro do produto para uma pessoa (tipo, titulo, mensagem e se ja foi lido). | 9 colunas | migration |
| `oauth_sandbox_snapshots` | Teste de configuracao OAuth de um provedor: escopos, URL de retorno e avisos encontrados, sem tocar na configuracao real. | 15 colunas | migration |
| `oauth_state_nonces` | Etapa 164: nonce de uso unico do fluxo OAuth de e-mail (10 min). Apagado no callback; so service_role acessa. | 7 colunas | migration |
| `oracle_rate_limits` | Teto de uso do Oraculo por organizacao e por acao, contado em janelas de tempo. | 7 colunas | migration |
| `oracle_v2_health` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | types.ts |
| `org_credit_budgets` | Etapa 151: teto mensal de credito pago por organizacao e provedor. Sem linha = sem teto. | 7 colunas | migration |
| `org_function_rate_limits` | Etapa 232: contador de requisicoes por (funcao, escopo, hora) das edge functions pagas. Escrito e lido so pela service_role. | 8 colunas | migration |
| `org_integrations` | Integracoes externas por org (HubSpot, Salesforce, Slack, etc.) | 8 colunas | migration |
| `org_leaderboard` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | types.ts |
| `org_proxies` | Proxies de saida cadastrados pela organizacao para a raspagem, com contagem de uso. | 10 colunas | migration |
| `org_retry_policies` | Politica de retentativa em vigor na organizacao e de qual sugestao ela veio. | 5 colunas | migration |
| `org_scrape_rate_limits` | Teto de raspagem da organizacao: quantas tarefas ao mesmo tempo e quantas por hora. | 6 colunas | migration |
| `org_violation_alert_settings` | A partir de quantas tentativas de acesso fora da organizacao o alerta de violacao dispara. | 7 colunas | migration |
| `org_violation_alerts` | Histórico de alertas de taxa de OrgMismatchError. Evento webhook: security.org_violation_threshold | 11 colunas | migration |
| `organization_invites` | Convites para entrar na organizacao: token de uso unico, papel oferecido, validade e se foi aceito ou revogado. | 11 colunas | migration |
| `organization_members` | Vinculo de uma pessoa com uma organizacao e o papel dela (admin, manager, sdr, viewer). E a tabela que todas as politicas de acesso consultam. | 9 colunas | migration |
| `organizations` | Workspace (empresa cliente) que separa todos os dados do produto; guarda dono, apelido na URL, exigencia de MFA, bloqueio por IP e enriquecimento automatico por CNPJ. | 12 colunas | migration |
| `organizations_deleted_audit` | R1.7: recorte da auditoria de um workspace excluido por excluir_workspace(). audit_logs e append-only e e expurgada para a FK nao travar o DELETE; este arquivo e a trilha que sobra. Leitura apenas por service_role (governanca). | 9 colunas | migration |
| `partition_advisories` | Aviso gerado quando uma tabela passou do limite da regra de particionamento, com a recomendacao e o aceite. | 13 colunas | migration |
| `partition_policies` | Regra que diz a partir de quantas linhas ou bytes uma tabela deveria ser particionada. | 10 colunas | migration |
| `pg_net_health_snapshots` | Foto periodica das chamadas HTTP feitas de dentro do banco (pg_net): volume, erros, latencia e fila. | 9 colunas | migration |
| `pii_redaction_rules` | Quais categorias de dado pessoal devem ser mascaradas ou removidas, por organizacao. | 7 colunas | migration |
| `places_api_usage` | Consumo mensal da API de Places por faixa de preco e o custo estimado em dolar. | 10 colunas | migration |
| `plans` | Catalogo de planos comerciais. Hoje so o teto de API por hora e aplicado. | 8 colunas | migration |
| `profiles` | Dados do usuario que nao ficam no `auth.users`: nome exibido, avatar, tema escolhido, preferencias de notificacao e se concluiu o onboarding. | 8 colunas | migration |
| `public_api_event_stream` | G5: events de audit_logs com ordem total (seq) para o trigger de polling do Zapier. | 10 colunas | migration |
| `push_subscriptions` | Assinaturas Web Push (PWA) por navegador e usuario. Escrita so pelo proprio dono da assinatura; envio pela edge push-send com service_role. | 9 colunas | migration |
| `qa_ingest_tokens` | Tokens de ingestao do pipeline de QA (somente hash SHA-256). Sem policies de RLS: acesso exclusivo da edge function qa-ingest-run via service_role. | 7 colunas | migration |
| `qa_reaper_runs` | Cada rodada do limpador: quantas tarefas voltaram para a fila e quantas foram dadas como mortas, por tipo de fila. | 14 colunas | migration |
| `qa_test_runs` | Resultado de uma rodada de testes registrada pelo CI: quantidade, falhas, cobertura e o commit. | 15 colunas | migration |
| `queue_sla_defaults` | Prazo padrao de cada tipo de fila e se ele pode ser ajustado automaticamente. | 7 colunas | migration |
| `queue_sla_history` | Historico de mudanca do prazo de cada fila, com quem mudou e de onde veio a mudanca. | 7 colunas | migration |
| `reaper_alert_history` | Alertas do limpador de tarefas travadas ja disparados, com o que foi encontrado. | 10 colunas | migration |
| `reaper_alert_settings` | Quando o limpador de tarefas travadas deve alertar: minimo de itens mortos por rodada e horas sem rodar. | 9 colunas | migration |
| `retry_policy_advisories` | Sugestao de nova politica de retentativa calculada a partir do historico, com a taxa de sucesso esperada e a confianca. | 20 colunas | migration |
| `robots_cache` | Cache do robots.txt por host, com validade, para respeitar o que cada site permite raspar. | 5 colunas | migration |
| `role_permissions` | Matriz de permissoes por papel e recurso (ver, criar, alterar, excluir, gerenciar). O menu, a tela e o banco leem daqui. | 11 colunas | migration |
| `sales_goal_progress` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | types.ts |
| `sales_goals` | Metas e cotas por membro (GAPS-ENTERPRISE:147). | 11 colunas | migration |
| `sales_goals_detailed` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | types.ts |
| `satisfaction_responses` | Resposta de pesquisa de satisfacao (nota e comentario), com o token de uso unico do convite. | 12 colunas | migration |
| `satisfaction_stats` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | types.ts |
| `satisfaction_surveys` | Pesquisas de NPS/CSAT por organizacao (GAPS-ENTERPRISE). | 10 colunas | migration |
| `scheduled_report_runs` | Cada envio de relatorio agendado: periodo coberto, estado, quantos destinatarios e o erro quando falhou. | 10 colunas | migration |
| `scheduled_reports` | Relatorios agendados por usuario. Escrita exige ser membro da organizacao indicada (A-003): o envio roda com service_role e usa organization_id desta linha para somar os numeros. | 16 colunas | migration |
| `scrape_dead_letter` | Item de raspagem que falhou ate o limite de tentativas; fica aqui para reprocessamento manual. | 12 colunas | migration |
| `scrape_jobs` | Tarefa de raspagem pedida pelo usuario (Google Maps e afins): configuracao, estado, quantidade de resultados e erro. | 18 colunas | migration |
| `scrape_queue` | Fila de trabalho da raspagem: payload, tentativas, proxima tentativa, reserva do worker e prioridade. | 20 colunas | migration |
| `scrape_results` | Resultado bruto de uma raspagem, ligado a tarefa e a empresa criada, com a marca de ja processado. | 8 colunas | migration |
| `scrape_worker_state` | Estado de cada worker de fila: quando pode rodar de novo, tamanho do ultimo lote e quantos lotes vieram vazios. | 6 colunas | migration |
| `sla_alert_history` | Alertas de prazo ja disparados, com taxa de violacao e percentis do momento. | 9 colunas | migration |
| `sla_alert_settings` | Percentual de violacao de prazo que dispara alerta, a janela observada e a amostra minima. | 8 colunas | migration |
| `sla_autotune_runs` | Cada ajuste automatico de prazo de fila: valor antigo, novo, se foi aplicado e o motivo. | 7 colunas | migration |
| `sla_snapshots` | Foto periodica do cumprimento de prazo por fila: amostra, violacoes e percentis de espera. | 13 colunas | migration |
| `stakeholders` | Pessoa de contato dentro de uma empresa prospectada (cargo, area, senioridade, e-mail, telefone, LinkedIn). | 22 colunas | migration |
| `team_members` | Membros de um time (public.teams). Usado por pode_ver_registro para visibilidade = team. | 5 colunas | migration |
| `teams` | Times dentro de uma organização; base do compartilhamento com visibilidade = team (gap A4). | 6 colunas | migration |
| `user_roles` | Papel GLOBAL da pessoa na plataforma (nao o da organizacao). Fonte de `has_role`, usada nas telas de administracao do produto. | 3 colunas | migration |
| `v_extensions_audit` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | types.ts |
| `v_lusha_cache_stats` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | types.ts |
| `v_lux_enrichment_health` | _(sem COMMENT ON TABLE — significado não documentado)_ | 22 colunas | types.ts |
| `v_sec_definer_anon_grants` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | types.ts |
| `vault_cookie_alert_history` | Alertas de cookie/segredo proximo do vencimento ja disparados, com a severidade. | 6 colunas | migration |
| `vault_cookie_snapshots` | Foto periodica da validade dos cookies/segredos guardados no cofre, por servico. | 9 colunas | migration |
| `warmup_profiles` | Regra de aquecimento da organizacao: quantos e-mails por dia no inicio, incremento, teto, dias da semana e janela de envio. | 12 colunas | migration |
| `web_scrape_dead_letter` | Tarefa de leitura de pagina que falhou ate o limite, com motivo, para reprocessamento. | 13 colunas | migration |
| `web_scrape_queue` | Fila de leitura de paginas da web: URL, formatos pedidos, esquema de extracao e limites por tarefa. | 23 colunas | migration |
| `web_scrape_results` | Conteudo extraido de uma pagina (titulo, descricao, markdown, links e JSON extraido) com o status HTTP da coleta. | 20 colunas | migration |
| `webhook_deliveries` | Cada tentativa de entrega de webhook: payload, status HTTP, erro, tentativas e proxima tentativa. | 14 colunas | migration |
| `webhooks` | Webhook cadastrado pelo cliente: URL, segredo de assinatura, eventos assinados e totais de envio. | 14 colunas | migration |
| `workflow_run_events` | Linha do tempo de uma execucao (inicio, pausa, retomada, fim), com chave de deduplicacao para nao repetir evento. | 8 colunas | migration |
| `workflow_runs` | Cada execucao de uma automacao: estado, passo atual, resultados, erro e os campos de pausa (`waiting_until`, `paused_*`) usados pela espera entre passos. | 22 colunas | migration |
| `workflows` | Automacao montada no editor: a sequencia de passos, a configuracao e o resumo dos resultados (leads processados e qualificados). | 15 colunas | migration |
| `app_role` (enum) | Papel do usuario na organizacao. Hierarquia: viewer < sdr < manager < admin. |  | banco |
| `audit_action` (enum) | create, update, delete, execute |  | banco |
| `automation_status` (enum) | pending, running, completed, failed, cancelled |  | banco |
| `campaign_status` (enum) | draft, active, paused, completed, archived |  | banco |
| `scrape_job_status` (enum) | pending, running, working, completed, failed, cancelled |  | banco |
| `scrape_queue_status` (enum) | queued, processing, succeeded, dead |  | banco |
| `web_scrape_status` (enum) | queued, processing, succeeded, failed, dead |  | banco |
| `workflow_status` (enum) | draft, active, paused, completed, failed, running, archived |  | banco |
| `StepType` (TS) | email \| wait \| condition \| notify \| webhook \| tag \| scrape \| enrich \| filter |  | `src/components/automation/WorkflowEditor.tsx` |
| `ScoreRange` (TS) | all \| 90+ \| 75-89 \| 60-74 \| <60 |  | `src/components/lux/company-filters-utils.ts` |
| `LifecycleStage` (TS) | lead \| mql \| sql \| oportunidade \| cliente \| churn |  | `src/components/lux/company-filters-utils.ts` |
| `ScoreTier` (TS) | excelente \| bom \| regular \| baixo |  | `src/components/lux/company-filters-utils.ts` |
| `ScoreStyleVariant` (TS) | padrao \| anel \| simples |  | `src/components/lux/company-filters-utils.ts` |
| `Forca` (TS) | high \| medium \| low |  | `src/components/lux/company-detail/strength.ts` |
| `DetailsKind` (TS) | certifications \| courses \| awards |  | `src/components/lux/lusha/DetailsModal.tsx` |
| `DMHistoryStatus` (TS) | done \| failed \| cancelled \| processing \| queued |  | `src/components/lux/lusha/historyUtils.ts` |
| `InviteFilter` (TS) | all \| pending \| accepted \| revoked \| expired |  | `src/components/lux/organizations/InviteSection.tsx` |
| `RealtimeStatus` (TS) | conectado \| conectando \| desconectado |  | `src/contexts/active-org-context.ts` |
| `AccountDeletionStatus` (TS) | none \| pending \| cancelled \| completed |  | `src/hooks/useAccountDeletion.ts` |
| `LatencySeverity` (TS) | critical \| warning \| ok |  | `src/hooks/useApiLatency.ts` |
| `FormatoStream` (TS) | ndjson \| cef \| json |  | `src/hooks/useAuditLogStreams.ts` |
| `AUTOMATION_TABLES` (TS) | "scrape_jobs", "workflow_runs", "workflows", "automation_steps", |  | `src/hooks/useAuditTrail.ts` |
| `AutomationStage` (TS) | scraping \| enrichment \| localization |  | `src/hooks/useAutomationsMonitor.ts` |
| `StageStatus` (TS) | done \| pending |  | `src/hooks/useAutomationsMonitor.ts` |
| `CircuitBreakerState` (TS) | closed \| open \| half-open |  | `src/hooks/useCircuitBreakers.ts` |
| `CnpjEnrichStatus` (TS) | idle \| loading \| queued \| success \| not_found \| invalid \| error |  | `src/hooks/useCnpjEnrich.ts` |
| `StatusConsentimento` (TS) | concedido \| revogado |  | `src/hooks/useConsentimento.ts` |
| `FINALIDADES` (TS) | "marketing_email", "marketing_whatsapp", "marketing_sms", "enriquecimento", "analytics", "compartilhamento_terceiros", |  | `src/hooks/useConsentimento.ts` |
| `AlertSeverity` (TS) | critical \| warning \| ok |  | `src/hooks/useDbHealth.ts` |
| `DlqQueueKind` (TS) | scrape \| web |  | `src/hooks/useDlqAlertSettings.ts` |
| `DlqHealthSeverity` (TS) | critical \| warning \| ok |  | `src/hooks/useDlqHealth.ts` |
| `DlqMotor` (TS) | instagram \| web |  | `src/hooks/useDlqReplay.ts` |
| `DsarRequestType` (TS) | access \| portability \| erasure \| rectification |  | `src/hooks/useDsar.ts` |
| `DsarStatus` (TS) | pending \| processing \| completed \| rejected |  | `src/hooks/useDsar.ts` |
| `EmailAccountAuditAction` (TS) | connected \| disconnected \| scope_changed \| tokens_refreshed \| reactivated \| deactivated \| error_recorded \| polled \| updated |  | `src/hooks/useEmailAccountAuditLog.ts` |
| `SuppressionReason` (TS) | unsubscribe \| bounce \| complaint \| manual |  | `src/hooks/useEmailSuppressions.ts` |
| `EmailSyncStatus` (TS) | success \| error \| skipped \| refresh_failed |  | `src/hooks/useEmailSyncLog.ts` |
| `TEMPLATE_CATEGORIES` (TS) | "prospeccao", "follow-up", "reuniao", "proposta", "reativacao", "geral", |  | `src/hooks/useEmailTemplates.ts` |
| `TEMPLATE_VARIABLES` (TS) | "{{empresa}}", "{{contato}}", "{{cargo}}", "{{cidade}}", "{{segmento}}", "{{remetente}}", |  | `src/hooks/useEmailTemplates.ts` |
| `EspelhoEntidade` (TS) | fornecedor \| transportadora |  | `src/hooks/useEspelhoEntidades.ts` |
| `InstagramTargetType` (TS) | profile \| posts \| hashtag \| comments |  | `src/hooks/useInstagramResults.ts` |
| `LeaderboardMetric` (TS) | won_value \| won_deals \| activities \| new_companies |  | `src/hooks/useLeaderboard.ts` |
| `LostReasonCategory` (TS) | price \| competitor \| timing \| no_budget \| no_fit \| no_response \| internal \| other |  | `src/hooks/useLostReasons.ts` |
| `MembershipAuditAction` (TS) | added \| removed \| role_changed \| left \| other |  | `src/hooks/useMembershipAuditLog.ts` |
| `MessageChannelKind` (TS) | whatsapp \| sms |  | `src/hooks/useMessageChannels.ts` |
| `View` (TS) | dashboard \| icp \| workflows \| companies \| intent \| campaigns \| ai-agent \| analytics \| settings \| gmaps \| map \| stakeholders \| scrape-results \| organizations \| deals \| integrations \| org-violations \| rls-discovery \| monitoring \| automations \| recycle-bin \| suppressions \| lusha \| espelho |  | `src/hooks/useNavigationHistory.ts` |
| `NavigationDirection` (TS) | forward \| back |  | `src/hooks/useNavigationHistory.ts` |
| `NbaActionType` (TS) | follow_up \| call \| email \| linkedin \| meeting \| proposal \| reengage \| close |  | `src/hooks/useNextBestActions.ts` |
| `NbaChannel` (TS) | email \| phone \| linkedin \| in_person |  | `src/hooks/useNextBestActions.ts` |
| `CATEGORIAS_DE_NOVIDADE` (TS) | "feature", "fix", "improvement", "security", "breaking", |  | `src/hooks/useNovidadesAdmin.ts` |
| `PAPEIS_GLOBAIS` (TS) | "admin", "manager", "sdr", "viewer" |  | `src/hooks/usePapeisGlobais.ts` |
| `PiiCategory` (TS) | email \| phone \| cpf \| cnpj \| credit_card \| secret |  | `src/hooks/usePiiRules.ts` |
| `PiiAction` (TS) | mask \| redact \| hash |  | `src/hooks/usePiiRules.ts` |
| `ReaperAlertReason` (TS) | dead_detected \| no_recent_run |  | `src/hooks/useReaperAlerts.ts` |
| `PermissionFlag` (TS) | can_view \| can_create \| can_update \| can_delete \| can_manage |  | `src/hooks/useRolePermissions.ts` |
| `JANELAS_DE_ROTINA` (TS) | { horas: 24, rotulo: "24 h" }, { horas: 72, rotulo: "3 dias" }, { horas: 168, rotulo: "7 dias" }, |  | `src/hooks/useRotinasHttp.ts` |
| `GoalPeriod` (TS) | month \| quarter \| year |  | `src/hooks/useSalesGoals.ts` |
| `GoalMetric` (TS) | won_value \| won_deals \| activities \| new_companies |  | `src/hooks/useSalesGoals.ts` |
| `SurveyKind` (TS) | nps \| csat |  | `src/hooks/useSatisfaction.ts` |
| `ReportMetric` (TS) | conversion \| enrichment \| pipeline \| campaigns |  | `src/hooks/useScheduledReports.ts` |
| `ReportFrequency` (TS) | daily \| weekly \| monthly |  | `src/hooks/useScheduledReports.ts` |
| `Skin` (TS) | gold \| blue \| green \| red \| purple \| orange |  | `src/hooks/useSkin.ts` |
| `ComponentState` (TS) | operational \| degraded \| outage \| unknown |  | `src/hooks/useStatusPage.ts` |
| `ResultadoLogin` (TS) | pendente \| sucesso \| falha \| bloqueado |  | `src/hooks/useTentativasLogin.ts` |
| `FiltroResultado` (TS) | todos \| sucesso \| falha \| bloqueado |  | `src/hooks/useTentativasLogin.ts` |
| `WebhookHealth` (TS) | ativo \| com-falhas \| desativado-por-erro |  | `src/hooks/useWebhooks.ts` |
| `WEBHOOK_EVENTS` (TS) | "companies.insert", "companies.update", "companies.delete", "deals.insert", "deals.update", "deals.delete", "stakeholders.insert", "stakeholders.update", "stakeholders.delete", "security.org_violation_threshold", "scrape_jobs.completed", "scrape_jobs.failed", "workflows.completed", "workflows.failed … |  | `src/hooks/useWebhooks.ts` |
| `TipoDeEventoDoRun` (TS) | run_claimed \| step_started \| step_completed \| step_failed \| run_completed \| run_failed \| run_paused \| run_resumed |  | `src/hooks/useWorkflowRunEvents.ts` |
| `AcaoDoWorkspace` (TS) | convite_criado \| convite_revogado \| convite_aceito \| convite_expirado \| convite_atualizado \| workspace_criado \| workspace_renomeado \| workspace_atualizado |  | `src/hooks/useWorkspaceActivity.ts` |
| `ModeloAtribuicao` (TS) | primeiro \| ultimo \| linear |  | `src/lib/attribution.ts` |
| `RELATORIOS_BI` (TS) | "summary", "funnel", "sectors", "sources", "campaigns", "scrapes", "workflows", |  | `src/lib/bi-embed.ts` |
| `SituacaoDeInicio` (TS) | sem-data \| agendada \| iniciada |  | `src/lib/campaign-start.ts` |
| `CampaignStatus` (TS) | active \| paused \| draft \| completed |  | `src/lib/campaigns.ts` |
| `DealStageKind` (TS) | open \| won \| lost |  | `src/lib/contentRecommendation.ts` |
| `CsvDelimiter` (TS) | , \| ; \| \t |  | `src/lib/csv-import.ts` |
| `DashboardLargura` (TS) | full \| half |  | `src/lib/dashboard-layout.ts` |
| `StageType` (TS) | open \| won \| lost |  | `src/lib/deal-stages.ts` |
| `EmailErrorKind` (TS) | auth \| sync |  | `src/lib/emailErrorMessages.ts` |
| `EmailErrorSeverity` (TS) | warning \| error \| fatal |  | `src/lib/emailErrorMessages.ts` |
| `EnrichFailureSeverity` (TS) | warning \| error |  | `src/lib/enrichFailureMessages.ts` |
| `HelpCategoryId` (TS) | primeiros-passos \| prospeccao \| automacao \| vendas \| dados-lgpd \| api \| conta |  | `src/lib/helpContent.ts` |
| `TERMINAIS` (TS) | "completed", "failed", "cancelled" |  | `src/lib/monitoringJobStatus.ts` |
| `AppRole` (TS) | admin \| manager \| sdr \| viewer |  | `src/lib/permissions.ts` |
| `Action` (TS) | view \| create \| edit \| delete \| manage |  | `src/lib/permissions.ts` |
| `Entity` (TS) | companies \| stakeholders \| deals \| campaigns \| workflows \| scrape_jobs \| integrations \| members \| invites \| audit_logs |  | `src/lib/permissions.ts` |
| `CheckSeverity` (TS) | ok \| warning \| error |  | `src/lib/redirectUriChecklist.ts` |
| `Sentimento` (TS) | positivo \| neutro \| negativo |  | `src/lib/social-signals.ts` |
| `TipoMidia` (TS) | imagem \| video \| carrossel |  | `src/lib/social-signals.ts` |
| `ContactSource` (TS) | lusha \| apollo |  | `src/lib/sourceQualityReport.ts` |
| `TaskRecurrence` (TS) | none \| daily \| weekly \| monthly |  | `src/lib/ta[REDACTED].ts` |
| `VARIAVEIS_OBRIGATORIAS` (TS) | "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PROJECT_ID", |  | `src/lib/validarEnv.ts` |
| `VisibilidadeRegistro` (TS) | private \| team \| org |  | `src/lib/visibility.ts` |
| `CapacidadeDeCusto` (TS) | email \| phone \| both |  | `src/lib/api/enrichmentCost.ts` |
| `WorkflowPhase` (TS) | scrape \| enrich \| ipc_score |  | `src/lib/api/workflows.ts` |
| `SortKey` (TS) | date \| volume |  | `src/lib/dlq/aggregations.ts` |
| `SortDir` (TS) | asc \| desc |  | `src/lib/dlq/aggregations.ts` |
| `Classification` (TS) | improved \| regressed \| stable \| new \| removed |  | `src/lib/resilience/compareReport.ts` |
| `GapSeverity` (TS) | critical \| warning \| info |  | `src/lib/resilience/report.ts` |
| `FaultType` (TS) | timeout \| rate_limit \| server_5xx \| client_4xx \| unavailable |  | `src/lib/resilience/simulator.ts` |
| `EVENTOS_DE_WORKFLOW` (TS) | "lead_criado", "negocio_mudou_estagio", "sinal_de_intencao", |  | `src/lib/workflows/eventos.ts` |
| `FaultKind` (TS) | rate_limit_429 \| timeout \| actor_run_failed \| empty_dataset |  | `supabase/functions/_shared/apify-gateway.ts` |
| `ApifyRunStatus` (TS) | READY \| RUNNING \| SUCCEEDED \| FAILED \| TIMING-OUT \| TIMED-OUT \| ABORTING \| ABORTED |  | `supabase/functions/_shared/apify-gateway.ts` |
| `ApolloRateReason` (TS) | ok \| cooldown \| minute_limit \| daily_limit \| unavailable |  | `supabase/functions/_shared/apollo-cache.ts` |
| `FormatoStream` (TS) | ndjson \| json \| cef |  | `supabase/functions/_shared/audit-stream-format.ts` |
| `UpsertStrategy` (TS) | place_id \| name_source \| manual |  | `supabase/functions/_shared/companies-upsert.ts` |
| `ServicoCookie` (TS) | lusha \| leadcontact \| linkedin |  | `supabase/functions/_shared/cookies.ts` |
| `CrmStatus` (TS) | sent_to_crm \| crm_duplicate \| error_crm |  | `supabase/functions/_shared/crm-funil.ts` |
| `TONS_VALIDOS` (TS) | "consultivo", "direto", "amigavel", "formal" |  | `supabase/functions/_shared/email-writer.ts` |
| `CapacidadeDeEnriquecimento` (TS) | email \| phone |  | `supabase/functions/_shared/enrichment-waterfall.ts` |
| `StatusDeProvider` (TS) | hit \| miss \| error \| skipped |  | `supabase/functions/_shared/enrichment-waterfall.ts` |
| `HikerErrorClass` (TS) | rate_limit \| server \| network \| client \| not_found \| auth \| timeout |  | `supabase/functions/_shared/hiker-client.ts` |
| `InstagramTargetType` (TS) | profile \| posts \| hashtag \| comments |  | `supabase/functions/_shared/instagram-config-hash.ts` |
| `LogLevel` (TS) | info \| warn \| error |  | `supabase/functions/_shared/log-estruturado.ts` |
| `TipoSinalNoticia` (TS) | news \| hiring \| funding \| layoffs \| exec_change |  | `supabase/functions/_shared/news-signals.ts` |
| `NotificationPrefKey` (TS) | email_notifs \| signal_notifs \| scrape_notifs \| weekly_report \| enrichment_notifs \| task_notifs |  | `supabase/functions/_shared/notification-preferences.ts` |
| `OmkarReviewsSort` (TS) | newest \| most_relevant \| highest_rating \| lowest_rating |  | `supabase/functions/_shared/omkar-gmaps-config.ts` |
| `LogLevel` (TS) | info \| warn \| error |  | `supabase/functions/_shared/oracle-logger.ts` |
| `MotivoDoLinkInvalido` (TS) | url_invalida \| destinatario_invalido \| assinatura_invalida \| sem_configuracao |  | `supabase/functions/_shared/pagina-de-link-invalido.ts` |
| `TierPlaces` (TS) | essentials \| pro \| enterprise |  | `supabase/functions/_shared/places-usage.ts` |
| `AppEnv` (TS) | dev \| staging \| prod |  | `supabase/functions/_shared/rlsTableRegistry.ts` |
| `ResultadoSmtp` (TS) | entregavel \| inexistente \| catch_all \| indefinido |  | `supabase/functions/_shared/smtp-check.ts` |
| `PORTAS_SMTP` (TS) | 25, 587 |  | `supabase/functions/_shared/smtp-check.ts` |
| `WEBHOOK_RETRY_DELAYS_MINUTES` (TS) | 1, 5, 15, 60, 360 |  | `supabase/functions/_shared/webhook-backoff.ts` |
| `WORKFLOW_PHASES` (TS) | "scrape", "enrich", "ipc_score" |  | `supabase/functions/_shared/workflow-phases.ts` |
| `TIPOS_DE_PASSO_DE_ACAO` (TS) | "email", "wait", "condition", "notify", "webhook", "tag", "filter", |  | `supabase/functions/_shared/workflow-steps.ts` |
| `TIPOS_DE_FASE` (TS) | "scrape", "enrich" |  | `supabase/functions/_shared/workflow-steps.ts` |
| `RAMOS_DE_PASSO` (TS) | "herdar", "sempre", "se_verdadeiro", "se_falso" |  | `supabase/functions/_shared/workflow-steps.ts` |
| `ScrapeJobStatus` (TS) | pending \| running \| working \| completed \| failed \| cancelled |  | `supabase/functions/_shared/domain/scrape-job-machine.ts` |
| `CriterioId` (TS) | sector \| location \| employees \| revenue \| online_presence |  | `supabase/functions/_shared/domain/ipc/scoring.ts` |
| `NivelPresencaOnline` (TS) | strong \| medium \| any |  | `supabase/functions/_shared/domain/ipc/scoring.ts` |
| `Provedor` (TS) | gmail \| outlook |  | `supabase/functions/calendar-sync/calendario.ts` |
| `ALLOWED_TABLES` (TS) | "companies", "deals", "stakeholders" |  | `supabase/functions/public-api/index-constants.ts` |
| `RELATORIOS` (TS) | "summary", "funnel", "sectors", "sources", "campaigns", "scrapes", "workflows", |  | `supabase/functions/public-api/reports.ts` |
| `Frequencia` (TS) | daily \| weekly \| monthly |  | `supabase/functions/send-scheduled-reports/agenda.ts` |
| `FormatoDoDestino` (TS) | slack \| teams \| discord \| google_chat \| generico |  | `supabase/functions/webhook-dispatcher/payload-do-destino.ts` |
| `EVENTOS_DE_WORKFLOW` (TS) | "lead_criado", "negocio_mudou_estagio", "sinal_de_intencao", |  | `supabase/functions/workflow-engine/eventos.ts` |

## Dados de referência (seed — planos, categorias, perfis fixos)

_nenhum item encontrado_

## Auditoria de consistência (código × schema) — trate como NÃO VERIFICADO

> `status`: inclui estados só de UI/realtime (ex.: `uploading`, `SUBSCRIBED`) que nunca vão ao banco — confira o arquivo antes de concluir que falta valor no enum.

| Tipo | Problema | Onde |
|---|---|---|
| status | valor `verified` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/auth/MFAVerify.tsx`<br>`compara:src/components/lux/settings/MFASetup.tsx`<br>`compara:src/hooks/useMFA.ts`<br>`compara:src/lib/mfa-policy.ts` |
| status | valor `SUBSCRIBED` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/LushaIntelligenceView.tsx`<br>`compara:src/contexts/ActiveOrgContext.tsx` |
| status | valor `CLOSED` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/LushaIntelligenceView.tsx`<br>`compara:src/contexts/ActiveOrgContext.tsx` |
| status | valor `fulfilled` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/StakeholderFinderView.tsx` |
| status | valor `string` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/lusha/LushaCookieHealthBanner.tsx` |
| status | valor `expiring_soon` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/lusha/LushaCookieHealthBanner.tsx` |
| status | valor `crit` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/monitoring/SlaCompliancePanel.tsx` |
| status | valor `CHANNEL_ERROR` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/contexts/ActiveOrgContext.tsx` |
| status | valor `TIMED_OUT` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/contexts/ActiveOrgContext.tsx` |
| status | valor `already_completed` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useDsar.ts` |
| status | valor `nao_encontrado` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/SurveyResponse.tsx`<br>`escreve:src/hooks/useSatisfaction.ts` |
| status | valor `falha_tecnica` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/SurveyResponse.tsx`<br>`escreve:src/hooks/useSatisfaction.ts` |
| status | valor `link_invalido` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/SurveyResponse.tsx`<br>`escreve:src/hooks/useSatisfaction.ts` |
| status | valor `nota_invalida` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/SurveyResponse.tsx`<br>`escreve:src/hooks/useSatisfaction.ts` |
| status | valor `accepting` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/AcceptInvite.tsx` |
| status | valor `masked` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/_shared/lusha-client.ts`<br>`escreve:supabase/functions/_shared/lusha-client.ts` |
| status | valor `processed` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/export-scrape-job/index.ts` |
| status | valor `unprocessed` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/export-scrape-job/index.ts` |
| status | valor `not_linked` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-pull-crm/index.ts` |
| status | valor `missing` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-pull-crm/index.ts` |
| status | valor `unchanged` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-pull-crm/index.ts` |
| status | valor `circuit_open` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/webhook-dispatcher/index.ts` |
| status | valor `preflight` para `phase` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-cookies-preflight/index.ts` |
| status | valor `ds-ganho` para `stage` usado no código não existe em nenhum enum do banco/TS | `compara:src/lib/demoDeals.ts` |
| status | valor `ds-perdido` para `stage` usado no código não existe em nenhum enum do banco/TS | `compara:src/lib/demoDeals.ts` |
| status | valor `startActorRun` para `stage` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/_shared/apify-gateway.ts` |
| status | valor `getDatasetItems` para `stage` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/_shared/apify-gateway.ts` |
| status | valor `needs_review` para `delivery_status` usado no código não existe em nenhum enum do banco/TS | `filtra:src/components/lux/campaigns/CampaignTrackingDrawer.tsx` |
| status | valor `string` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/email-oauth-callback/index.ts` |
| status | valor `ligado` para `estado` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/settings/PushNotificationsPanel.tsx`<br>`compara:src/hooks/usePushSubscription.ts` |
| status | valor `negado` para `estado` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/lux/settings/PushNotificationsPanel.tsx`<br>`compara:src/hooks/usePushSubscription.ts` |
| status | valor `indisponivel` para `estado` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/usePushSubscription.ts` |
| status | valor `object` para `step` usado no código não existe em nenhum enum do banco/TS | `compara:src/lib/campaigns.ts` |
| status | valor `email_intro` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:src/lib/demoData.ts` |
| status | valor `follow_up_1` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:src/lib/demoData.ts` |
| status | valor `linkedin_connect` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:src/lib/demoData.ts` |
| status | valor `follow_up_2` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:src/lib/demoData.ts` |
| status | valor `email_reengagement` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:src/lib/demoData.ts` |
| status | valor `number` para `step` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/campaign-dispatch/index.ts` |
| status | valor `read_pricing` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts` |
| status | valor `record_enrichment_cost` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts` |
| status | valor `enrich_email` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts` |
| status | valor `enrich_phone` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts` |
| status | valor `cb_check` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts`<br>`escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `cookie_preflight` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts`<br>`escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `org_check` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts`<br>`escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `lock_contacts` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts` |
| status | valor `batch_done` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-enrich-contact/index.ts` |
| status | valor `push_crm` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-push-crm/index.ts` |
| status | valor `credit_budget` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `dept_resolve` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `idempotent_hit` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `session_create` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `company_search` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `dept_search` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `dept_fallback_apollo` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `dedup_leads` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `insert_contacts` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `search_done` para `step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/oracle-search-decisors/index.ts` |
| status | valor `expiring_soon` para `health_status` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/lusha-cookie-health/index.ts` |
| status | valor `job_exports` para `etapa` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/export-scrape-job/index.ts` |
| status | valor `storage` para `etapa` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/export-scrape-job/index.ts`<br>`escreve:supabase/functions/prune-job-exports/index.ts` |
| status | valor `save` para `current_step` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/workflow-engine/execucao.ts` |
| coluna | coluna `pipedrive_id` usada no código não existe no schema de `companies` |  |
| coluna | coluna `salesforce_id` usada no código não existe no schema de `companies` |  |
| coluna | coluna `card_stage` usada no código não existe no schema de `lusha_contacts` |  |
| coluna | coluna `crm_card_id` usada no código não existe no schema de `lusha_contacts` |  |
| coluna | coluna `phone` usada no código não existe no schema de `profiles` |  |
| tabela | tabela `a` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `contacts` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `dashboard_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `emails` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `fantasma` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `fixture_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `ghost_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `payments` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `runtime_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `so_teste` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `t` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `t1` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `tabela` usada no código não existe nas migrations/types do repo | `scripts/ci/check-org-wrapper.mjs`<br>`scripts/inventario/gerar-repo.mjs` |
| tabela | tabela `tools_runtime` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `tx` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| rls | `audit_log_streams`: front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/hooks/useAuditLogStreams.ts` |
| rls | `cnpj_enrich_cache`: RLS ligado sem nenhuma política → só service_role acessa |  |
| rls | `cnpj_enrich_rate_state`: RLS ligado sem nenhuma política → só service_role acessa |  |
| rls | `consentimento_atual`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useConsentimento.ts` |
| rls | `deal_lost_reason_stats`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useLostReasons.ts` |
| rls | `email_template_stats`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useEmailTemplates.ts` |
| rls | `oauth_state_nonces`: RLS ligado sem nenhuma política → só service_role acessa |  |
| rls | `org_leaderboard`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useLeaderboard.ts` |
| rls | `qa_ingest_tokens`: RLS ligado sem nenhuma política → só service_role acessa |  |
| rls | `sales_goals_detailed`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useSalesGoals.ts` |
| rls | `satisfaction_stats`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useSatisfaction.ts` |
| tenant | `health_checks` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `circuit_breakers` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `auth_rate_limits` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `db_health_snapshots` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `partition_policies` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `partition_advisories` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `circuit_breaker_snapshots` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `circuit_breaker_alert_history` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `vault_cookie_snapshots` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `vault_cookie_alert_history` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `scrape_worker_state` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `robots_cache` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `pg_net_health_snapshots` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `qa_test_runs` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `qa_reaper_runs` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `reaper_alert_history` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `sla_alert_history` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `sla_snapshots` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `cnpj_enrich_cache` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `cnpj_enrich_rate_state` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `cnpj_enrich_queue` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `queue_sla_defaults` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `queue_sla_history` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `sla_autotune_runs` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `apollo_search_cache` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `apollo_rate_state` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `api_rate_limits` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `scheduled_report_runs` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `qa_ingest_tokens` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `cron_http_archive` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `cron_job_esperado` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `account_deletion_requests` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `org_function_rate_limits` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `mirror_origins` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `mirror_suppliers` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `mirror_carriers` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `mirror_contacts` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `mirror_employees` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| tenant | `v_sec_definer_anon_grants` não tem coluna `organization_id` (isolamento por tenant pode estar incompleto) |  |
| edge | edge function `dashboard-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `fixture-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `ghost-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `inexistente` invocada mas não existe em supabase/functions/ | `scripts/ai-context/cenarios.mjs` |
| edge | edge function `orphan-fn` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `other` invocada mas não existe em supabase/functions/ | `scripts/ai-context/cenarios.mjs` |
| edge | edge function `runtime-fn` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `runtime-missing` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `send-email` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `tools-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `dashboard_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `demo` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/test_snapshot.py` |
| rpc | RPC `fixture_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `fn` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/snapshot.py` |
| rpc | RPC `ghost_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `is_admin` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `nome` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/snapshot.py` |
| rpc | RPC `r1` chamada mas não definida nas migrations/types | `scripts/ai-context/cenarios.mjs` |
| rpc | RPC `runtime_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `tools_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `e2e/rls-guarantees.spec.ts` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `scripts/regras_negocio/generate.py` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/components/lux/monitoring/AutomationStatusPanel.tsx` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/components/lux/organizations/TransferRecordsDialog.tsx` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/useChecklistPrimeirosPassos.ts` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/__tests__/contagemTotalListas.test.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/integrations/supabase/withOrg.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/integrations/supabase/__tests__/withOrg.batch.test.ts` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/integrations/supabase/__tests__/withOrg.bulkDelete.test.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/test/mockSupabaseClient.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/export-scrape-job/index.ts` |
| dinâmico | 6 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/extension-ingest/index.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/profile-avatar/index.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/prune-job-exports/index.ts` |
| dinâmico | 5 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/public-api/index.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/public-api/reports.ts` |
| dinâmico | 5 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/rls-tests/index.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/sync-espelho/index.ts` |

## Lacunas — o que este contexto NÃO consegue responder (perguntas para o dono do negócio)

- Nenhuma regra manual em `manual/`: prazos, limites, exceções comerciais, quem aprova o quê — só o negócio sabe.
- `companies.business_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `companies.funding_stage` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `workflow_runs.current_step` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `workflow_runs.paused_step_index` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `campaign_recipients.current_step` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `campaign_recipients.last_step_error` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `campaign_recipients.personalized_step` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `campaign_messages.step_index` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `campaign_messages.delivery_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `automation_execution_logs.step_name` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `automation_execution_logs.step_index` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `automation_execution_logs.http_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `vault_cookie_snapshots.health_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `web_scrape_results.http_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `robots_cache.http_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `workflow_run_events.step_name` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `company_lifecycle_history.from_stage` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `mirror_employees.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `enrichment_provider_runs.http_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `audit_log_stream_deliveries.http_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `consentimento_atual.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_extensions_audit.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `v_lux_enrichment_health.cnt_other_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- 12/164 tabelas sem `COMMENT ON TABLE` — o significado de negócio não está no schema: `consentimento_atual`, `deal_lost_reason_stats`, `org_leaderboard`, `sales_goal_progress`, `sales_goals_detailed`, `satisfaction_stats`, `email_template_stats`, `oracle_v2_health`, `v_extensions_audit`, `v_lusha_cache_stats`, `v_lux_enrichment_health`, `v_sec_definer_anon_grants`
- Há tabelas usadas no código sem migration no repo — o schema real pode ter sido alterado pelo painel.

## Regras manuais presentes

_nenhuma — copie `manual/TEMPLATE-regras-de-negocio.md`_

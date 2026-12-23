# AUDITORIA DE DESIGN — Promo Lux V2 (LUX IA)

Data: 23/12/2026. Base: commit `57dc64e9`, o mesmo que está no ar em `promo-lux-v2.vercel.app`.
Documento completo da auditoria. O padrão decidido está em [PADRAO-ALVO.md](./PADRAO-ALVO.md) e a execução em [PLANO-150.md](./PLANO-150.md).

**Sumário:** [Resumo para o dono](#0-resumo-para-o-dono) · [O que importa](#1-o-que-importa-neste-sistema) · [Inventário](#2-inventário-em-números) · [Espaços vazios e quebras](#3-espaços-vazios-e-quebras) · [Percurso das tarefas](#4-percurso-das-tarefas) · [Achados por tela](#5-achados-por-tela) · [Nielsen](#6-as-10-heurísticas-de-nielsen) · [Cobertura](#7-cobertura) · [Fora de escopo](#8-fora-de-escopo) · [Não verificado](#9-não-verificado)

---

## 0. Resumo para o dono

O sistema tem uma base boa: uma biblioteca de componentes só, uma família de ícones só, um tema com 6 peles e quase toda a cor já vinda do tema. O problema não é falta de estilo, é **medida**. Quase um terço dos textos é pequeno demais, a página escapa da tela em 13 das 28 telas internas, e cada tela decidiu sozinha o tamanho dos seus cards, botões e avisos.

**Achei 264 problemas com evidência.** Os 150 de maior impacto viraram etapas.

### Atenção: três telas caem hoje

Fora do escopo de design, mas é o mais grave que encontrei. Detalhe na [seção 8](#8-fora-de-escopo).

1. **Monitoramento, aba Rate Limits:** a página inteira cai sempre que a aba é aberta.
2. **Monitoramento, aba Reaper:** a página cai quando já existe configuração de alerta salva.
3. **Configurações:** a tela inteira cai para a organização que tem um perfil de aquecimento de e-mail.

### Notas

| Dimensão | Nota | Número que sustenta |
|---|---|---|
| Quebras de design | 5,4 | 15 das 28 telas internas não rolam para o lado em nenhuma largura (54%) |
| Espaço vazio | 5,7 | 16 das 28 telas ocupam ao menos 30% da área quando estão sem dados, em 1366 px (57%); em 1920 px são 9 |
| Tamanho dos textos | 6,8 | 68% dos 2.946 tamanhos estão na escala; 906 usos têm menos de 12 px |
| Contraste | 6,2 | 291 de 468 combinações de cor passam no mínimo (62%) |
| Cor | 9,2 | 92% dos usos vêm do tema; 492 usos em 64 arquivos não vêm |
| Espaçamento | 8,2 | 82% de 5.412 usos estão na escala |
| Forma (cantos, sombra, camada) | 7,2 | raio 79%, sombra 55%, camada 82% |
| Altura de botões e campos | 5,8 | 58% de 635 alturas são 32, 36 ou 40 px |
| Ícones | 4,3 | 43% de 1.733 ícones têm 16, 20 ou 24 px; 509 têm 12 px ou menos |
| Movimento | 2,5 | 22 de 88 durações ficam entre 150 e 250 ms; 21 animações não param nunca |
| Formulários | 4,4 | cerca de 230 de 414 campos não estão ligados ao rótulo |
| Botões de ícone com nome | 9,1 | 126 de 139 têm nome para leitor de tela |

**Média simples: 6,2.**

### Os 10 piores problemas

1. **A nota da empresa fica fora da tela no notebook.** A tabela de Empresas é 297 px mais larga que a janela em 1366 px; Score, Status e ações somem à direita (E006).
2. **No celular, os botões principais ficam fora da tela.** "Nova Empresa", "Novo Negócio" e "Nova Campanha" só aparecem arrastando a página de lado (E007, E011, E013).
3. **As abas escapam da tela no celular.** Em Integrações, Analytics, Lixeira e Automações, as últimas abas não são alcançáveis sem arrastar a página (E001).
4. **Só 5 empresas cabem por tela no notebook.** Cada linha tem 85 px e a lista começa a 350 px do topo; o normal é caber 8 ou mais (E086).
5. **Um terço dos textos é menor que 12 px.** São 906 usos em 177 arquivos; em 12 das 28 telas internas o tamanho mais comum é 9, 10 ou 11 px (E054).
6. **Erro parece lista vazia, e carregando parece zero.** Pipeline, Workflows, Stakeholders, Automações e Monitoramento mostram 0 quando a consulta ainda não voltou ou falhou (E106, E113, E124).
7. **Disparos e exclusões acontecem no primeiro clique.** Enviar campanha, limpar conversa, excluir raspagem, remover workflow e apagar meta não pedem confirmação (E111, E114, E119).
8. **No painel de notificações, o X fica em cima da lixeira.** Quem quer fechar pode apagar todas (E015).
9. **Texto de aviso ilegível no tema claro.** O amarelo de alerta sobre fundo amarelo tem contraste de 2,61 a 3,23; o mínimo é 4,5 (E046).
10. **Partes da tela em inglês, sem acento ou com código interno.** "API Health", "Operational", "google_maps", "Atribuicao", "avaliaçãoões" (E134, E133, E023).

### O que o usuário vai perceber depois

- A página para de escorregar para o lado, no notebook e no celular.
- A lista de Empresas mostra 8 ou mais linhas por tela, com a nota sempre visível.
- Dá para ler tudo sem forçar a vista, inclusive no tema claro.
- Zero passa a significar zero; carregando e erro têm cara própria.
- Nada é enviado ou apagado sem perguntar antes, citando o item.
- Botões, cards e avisos têm o mesmo tamanho em todas as telas. Ninguém precisa reaprender nada.

---

## 1. O que importa neste sistema

### 1.1 Para que serve

O LUX IA é um sistema de inteligência de vendas B2B: define o cliente ideal (IPC), captura empresas no Google Maps, completa os dados, dá uma nota de 0 a 100, encontra os decisores, dispara campanhas e acompanha os negócios até fechar. Fonte: `docs/FUNCIONALIDADES.md:29` e o menu em `src/components/lux/layout/nav-items.ts:94`.

### 1.2 Quem usa

| Perfil | O que faz | Onde e quanto usa |
|---|---|---|
| **SDR / vendedor** (`sdr`) | acha, qualifica e aborda empresas; move negócios | notebook de escritório, o dia todo; celular em visita |
| **Gestor** (`manager`) | acompanha metas, conversão e campanhas; distribui | notebook e monitor grande, várias vezes ao dia |
| **Administrador** (`admin`) | pessoas, chaves, filas, saúde e auditoria | monitor grande, uso eventual |
| **Leitor** (`viewer`) | consulta sem alterar | eventual |

Hierarquia dos papéis em `src/hooks/usePermissions.ts:76`. A frequência e o aparelho são inferidos do tipo de tarefa e dos componentes de celular existentes (`MobileBottomNav`); não há medição de uso no repositório: **NÃO VERIFICADO** com dados reais.

### 1.3 Tarefas frequentes, passo a passo

**SDR / vendedor**
1. Ver o que exige ação hoje: Dashboard → aviso, tarefa ou sinal → tela do item.
2. Achar uma empresa: Empresas → busca ou filtro → linha → detalhe.
3. Qualificar: Empresas → ordenar por nota → favoritar, enriquecer, ajustar dono.
4. Trazer empresas novas: Google Maps → Nova raspagem → Resultados → importar.
5. Achar o decisor: Oráculo → domínio e departamento → contatos → salvar.
6. Abordar: Campanhas → Nova campanha → destinatários → enviar → acompanhar.
7. Avançar o negócio: Pipeline → card → detalhe → tarefa ou etapa.
8. Reagir a sinal: Sinais de intenção → sinal → empresa → contato.

**Gestor**
1. Ler o resultado: Dashboard → indicadores → Analytics.
2. Conferir conversão e metas: Analytics → Conversão, Metas, Ranking.
3. Revisar o funil: Pipeline → total por etapa → negócios parados.
4. Acompanhar campanha: Campanhas → rastreio → respostas.
5. Ajustar o perfil ideal: Configurar IPC → critérios e pesos → salvar.
6. Automatizar: Workflows → novo fluxo → agenda → histórico.

**Administrador**
1. Convidar e definir papel: Workspaces → convite → papel.
2. Gerar chave ou webhook: API & Webhooks → Nova chave → copiar.
3. Ver se está no ar: Status do sistema → item com falha.
4. Destravar fila: Monitoramento técnico → Fila ou Triagem → reprocessar.
5. Recuperar item apagado: Lixeira → aba → restaurar.

**Leitor**
1. Consultar empresa: Empresas → busca → detalhe.
2. Consultar resultado: Dashboard → Analytics.

### 1.4 Referências de proporção

| Produto | O que mede | O que adotamos |
|---|---|---|
| [IBM Carbon, tabela de dados](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/specifications) | linhas de 24, 32, 40, 48 e 64 px; texto da linha e do cabeçalho com 14 px, cabeçalho em 600; 64 px só com duas linhas de conteúdo | linha de 40 px, 48 px com duas linhas de texto |
| [Salesforce, modo Compacto](https://developer.salesforce.com/blogs/2018/08/new-density-settings-for-the-lightning-experience-ui-in-winter-19) | 30% mais informação por tela; título de card de 16 para 14 px; altura de linha de 1,5 para 1,3; respiro do card reduzido de 16 para 8 e 12 px | título de card de 16 px, respiro de 16 px, corpo de 14 px |
| [Pipedrive, card de negócio](https://support.pipedrive.com/en/article/deal-card-customization-sorting) | 5 dados por padrão: título, contato e empresa, valor, etiqueta e dono; os que pedem ação primeiro no topo da etapa | card curto, com o que exige ação em destaque |

São referência de tamanho e densidade, não de aparência.

### 1.5 Reconhecimento técnico

- **Base:** Vite 8, React 19, TypeScript, motor do Tailwind 4 com `tailwind.config.ts`, shadcn/ui sobre Radix, `lucide-react` (única biblioteca de ícones), framer-motion, Recharts e Leaflet.
- **Tokens:** variáveis CSS em `src/index.css:12` a `src/index.css:460` (6 peles × claro e escuro) e nomes em `tailwind.config.ts:22`.
- **Fontes:** Google Fonts por `@import` em `src/index.css:1`.
- **Rotas:** 17 em `src/App.tsx`; a rota `/` carrega 24 telas por `?view=`.
- **Componentes:** 32 de base em `src/components/ui` e 269 em `src/components/lux`.

### 1.6 Como foi medido

- **Código:** 568 arquivos de `src/`, sem testes, varridos por script.
- **Telas:** o mesmo commit que está na Vercel, aberto em navegador com dados simulados, em 375, 1366 e 1920 px e em 6 situações (cheia, extrema, vazia, 1 item, erro, carregando), além do tema claro.
- **Produção:** login, status, ajuda, privacidade, redefinir senha, 404 e o modo demonstração (6 telas) foram abertos em `promo-lux-v2.vercel.app` nas 3 larguras. As mesmas quebras aparecem lá: Empresas rola 251 px para o lado em 1366 px e Campanhas, 183 px em 375 px.
- **Conferência:** sete revisões por grupo de telas levantaram 231 achados; duas conferências independentes reabriram cada arquivo citado. Os 231 foram confirmados, com contagem, linha ou texto corrigidos em 33, e 25 saíram por repetir outro achado ou por mudar comportamento.
- **Limite:** nenhum dado real foi lido. As medidas usam conteúdo simulado; o tamanho exato de cada estouro varia com o dado.

### 1.7 Tipo de cada tela, o que se procura e a ação principal

Todas são telas de **trabalho**, exceto Entrar, Autorizar aplicativo, Redefinir senha, Convite, Pesquisa, Status público, Ajuda, Privacidade e 404, que são **vitrine** (públicas).

| Tela | Tipo | Informação procurada primeiro | Ação principal |
|---|---|---|---|
| Empresas | lista | Quais empresas têm melhor nota e como falar com elas | Abrir a empresa certa ou cadastrar uma nova |
| Empresas: detalhe da empresa | detalhe | Contatos, sinais e dados de cadastro da empresa | Escolher o contato e iniciar a abordagem |
| Empresas: Nova e Editar empresa | formulario | Quais campos são obrigatórios e onde salvar | Salvar a empresa |
| Stakeholders | catalogo | Quem decide na empresa e como contatar | Copiar o e-mail ou abrir o LinkedIn do decisor |
| Sinais de intenção | lista | Qual empresa deu sinal forte e recente | Abrir o sinal e agir sobre ele |
| Mapa de Empresas | painel | Onde estão as empresas de melhor nota | Achar uma região e abrir a empresa pelo pino |
| Resultados de raspagem | lista | O que foi coletado e ainda não virou empresa | Converter o resultado pendente em empresa |
| Google Maps | Operação com lista de raspagens | Quais raspagens estão rodando e quantas empresas trouxeram | Nova Raspagem |
| Oráculo | Busca com formulário, histórico e resultados | Nome, cargo e contato dos decisores de uma empresa | Buscar Decisores |
| Fornecedores e Transportadoras | Consulta somente leitura | Dados de contato de um fornecedor ou transportadora | Buscar por nome, CNPJ ou e-mail |
| Automações (Tempo Real) | Painel de acompanhamento | Quais empresas estão paradas e em que etapa | Atualizar e trocar de aba |
| Lista de Supressão | Lista com inclusão rápida | Se um e-mail está bloqueado e por quê | Suprimir |
| Enriquecimento por CNPJ | Configuração com monitoramento | Se a chave está ativa e quanto do limite foi usado | Ligar o preenchimento automático |
| Dashboard | painel | Quantas empresas, receita, conversão e o que mudou desde a última visita | Abrir a área que precisa de atenção ou iniciar uma raspagem |
| Casca do sistema (menu, cabeçalho, barra inferior, busca, atalhos, novidades, notificações, tema, conta) | navegação | Onde estou e como chego à próxima tela | Trocar de tela |
| Entrada | formulário público | Onde digitar e-mail e senha ou entrar com Google | Entrar |
| Autorização de aplicativo | confirmação pública | Quem está pedindo acesso e o que vai poder fazer | Aprovar |
| Redefinir senha | formulário público | Se o link vale e onde digitar a nova senha | Redefinir senha, ou voltar ao login quando o link venceu |
| Convite | confirmação pública | Para qual workspace fui convidado | Aceitar convite |
| Pesquisa de satisfação | formulário público | A pergunta e a escala | Escolher a nota e enviar |
| Status da plataforma | página pública informativa | Está tudo funcionando? | Nenhuma, só consulta |
| Central de Ajuda | página pública de leitura | Como fazer uma tarefa | Buscar ou abrir um artigo |
| Política de privacidade | página pública de leitura | Quem cuida dos dados e como falar com essa pessoa | Escrever para o encarregado |
| Painel incorporado | painel público somente leitura | Os números do relatório compartilhado | Nenhuma, só consulta |
| Página não encontrada | erro público | O que houve e como voltar | Ir para o Dashboard |
| Falhas (ErrorBoundary e FalhaDaTela) | erro | O que houve e se perdi algo | Tentar de novo |
| Pipeline | painel | Em que etapa está cada negócio, quanto vale e o total do funil | Mover um negócio de etapa e criar negócio |
| Campanhas | lista | Quais campanhas estão ativas e quanto foi aberto e respondido | Criar campanha |
| Workflows | lista | Quais automações estão ativas, quando rodaram e se deram certo | Criar workflow e executar agora |
| Configurar IPC | configuracao | Quais critérios definem o cliente ideal e quanto pesa cada um | Ajustar pesos e salvar |
| Agente IA | conversa | A última resposta do agente | Enviar uma pergunta |
| Analytics | painel | Conversão do funil, receita por campanha e ritmo das metas | Exportar relatório |
| Configurações | configuracao | Meus dados, segurança e conexões da empresa | Salvar alterações |
| API & Webhooks | configuracao | Quais chaves, webhooks e caixas de e-mail estão ativos | Criar chave, webhook ou conectar caixa |
| Workspaces | configuracao | Quem tem acesso e com qual papel | Convidar membro |
| Lixeira | lista | O item apagado e quanto falta para sumir de vez | Restaurar |
| Violações de Organização | lista | Tentativas bloqueadas recentes e de onde vieram | Filtrar e investigar o registro |
| RLS Discovery | lista | Quais tabelas estão fora dos testes de acesso | Copiar snippet das tabelas faltantes |
| Status do Sistema | painel | Se o sistema está saudável agora | Identificar a fonte com problema |
| Plataforma (Admin) | configuracao | Quem tem papel de plataforma | Conceder papel |
| Empresas (Admin) | lista | Empresas de todos os workspaces que administro | Buscar empresa |

As 30 abas do Monitoramento Técnico estão na [seção 5](#5-achados-por-tela).

---

## 2. Inventário em números

### 2.0 Linha de base

É o número que mede o progresso. Refaça a contagem ao fim de cada onda.

| Dimensão | Usos | Dentro do padrão | % |
|---|---|---|---|
| Tamanho de texto | 2.946 | 2.004 | **68%** |
| Espaçamento | 5.412 | 4.413 | **82%** |
| Raio | 957 | 759 | **79%** |
| Sombra | 93 | 51 | **55%** |
| Camada (z-index) | 55 | 45 | **82%** |
| Altura de controle (32, 36, 40 px) | 635 | 367 | **58%** |
| Ícone (16, 20, 24 px) | 1.733 | 751 | **43%** |
| Cor vinda do tema | 6.092 | 5.600 | **92%** |
| Contraste de texto e borda | 468 combinações | 291 | **62%** |
| Título de card no tamanho do componente | 111 | 27 | **24%** |
| Etiqueta sem tamanho próprio | 361 | 227 | **63%** |
| Rótulo sem tamanho próprio | 267 | 110 | **41%** |
| Duração de animação (150 a 250 ms) | 88 | 22 | **25%** |
| Campo ligado ao rótulo | 414 | 184 | **44%** |
| Telas internas sem rolagem lateral | 28 | 15 | **54%** |

### 2.1 Escala e proporção

**Os 30 maiores textos do sistema**

| # | Tamanho | Onde aparece | Arquivo |
|---|---|---|---|
| 1 | 60 px | Número 404 (vitrine) | `src/pages/NotFound.tsx:16` |
| 2 | 30 a 36 px | Número dos 4 indicadores do Dashboard | `src/components/lux/StatsGrid.tsx:215` |
| 3 | 30 px | Título de Status do Sistema | `src/components/lux/monitoring/MonitoringView.tsx:125` |
| 4 | 30 px | Marca na tela de entrada (vitrine) | `src/components/lux/auth/AuthLogo.tsx:45` |
| 5 | 30 px | Nota de prévia do IPC | `src/components/lux/ICPConfigView.tsx:290` |
| 6 | 24 a 30 px | Título de Violações de Organização | `src/components/lux/OrgViolationsView.tsx:164` |
| 7 | 30 px | Título de Automações em Tempo Real | `src/components/lux/automations/AutomationsRealtimeView.tsx:26` |
| 8 | 30 px | Título do Monitoramento Técnico | `src/pages/Monitoring.tsx:371` |
| 9 | 24 px | Título padrão de todo card (84 de 111 usos trocam) | `src/components/ui/card.tsx:19` |
| 10 | 24 px | Título da tela de falha | `src/components/lux/ErrorBoundary.tsx:67` |
| 11 | 24 px | Título de Lista de Supressão | `src/components/lux/EmailSuppressionsView.tsx:59` |
| 12 | 24 px | Título de Histórico de QA | `src/components/lux/monitoring/QaHistoryPanel.tsx:151` |
| 13 | 24 px | Números da Saúde do Banco | `src/components/lux/monitoring/DbHealthDashboard.tsx:228` |
| 14 | 24 px | Números do Status do Sistema | `src/components/lux/monitoring/MonitoringView.tsx:144` |
| 15 | 24 px | Título de Google Maps | `src/components/lux/GmapsScraperView.tsx:173` |
| 16 | 24 px | Título de Fornecedores | `src/components/lux/EspelhoView.tsx:134` |
| 17 | 24 px | Números do Analytics | `src/components/lux/AnalyticsView.tsx:125` |
| 18 | 24 px | Título do Agente IA | `src/components/lux/AIAgentView.tsx:212` |
| 19 | 24 px | Título do Oráculo | `src/components/lux/LushaIntelligenceView.tsx:1271` |
| 20 | 24 px | Título de Empresas | `src/components/lux/CompaniesView.tsx:561` |
| 21 | 24 px | Números de Sinais de intenção | `src/components/lux/IntentSignalsView.tsx:484` |
| 22 | 24 px | Título do Pipeline | `src/components/lux/DealsView.tsx:131` |
| 23 | 24 px | Saudação do Dashboard | `src/components/lux/DashboardView.tsx:226` |
| 24 | 24 px | Números de Stakeholders | `src/components/lux/StakeholderFinderView.tsx:395` |
| 25 | 24 px | Receita atribuída | `src/components/lux/analytics/AttributionTab.tsx:73` |
| 26 | 24 px | Número no centro do anel | `src/components/lux/analytics/AnimatedDonut.tsx:43` |
| 27 | 24 px | Números de Automações | `src/components/lux/automations/AutomationKpiCards.tsx:50` |
| 28 | 24 px | Emoji no painel de CRM | `src/components/lux/settings/CrmPanel.tsx:149` |
| 29 | 24 px | Emoji no detalhe do Oráculo | `src/components/lux/lusha/DetailsModal.tsx:66` |
| 30 | 24 px | Título de Resultados de raspagem | `src/components/lux/ScrapeResultsView.tsx:316` |

**30 px ou mais em tela de trabalho:** 6 lugares (indicadores do Dashboard, nota do IPC e os títulos de Status do Sistema, Violações, Automações e Monitoramento).

**Tela → título de página, corpo mais comum e razão** (1366 px, tela cheia)

| Tela | Título | Corpo mais comum | Razão | Texto abaixo de 12 px | Primeiro dado (y) | Linhas visíveis |
|---|---|---|---|---|---|---|
| Dashboard | 24 px (h2) | 10 px | 2,4x | 53% | 3112 px | 0 |
| Analytics | 24 px (h2) | 12 px | 2,0x | 10% | 441 px | 1 |
| Configurar IPC | 24 px (h2) | 10 px | 2,4x | 60% | — | — |
| Empresas | 24 px (h2) | 10 px | 2,4x | 47% | 350 px | 5 |
| Sinais de intenção | 24 px (h2) | 10 px | 2,4x | 58% | — | — |
| Stakeholders | 24 px (h2) | 9 px | 2,7x | 58% | — | — |
| Oráculo | 24 px (h1) | 12 px | 2,0x | 13% | 1904 px | 0 |
| Fornecedores e Transportadoras | 24 px (h1) | 12 px | 2,0x | 0% | — | — |
| Pipeline | 24 px (h1) | 9 px | 2,7x | 58% | — | — |
| Workflows | 24 px (h2) | 12 px | 2,0x | 4% | — | — |
| Google Maps | 24 px (h2) | 10 px | 2,4x | 50% | — | — |
| Resultados de raspagem | 24 px (h2) | 10 px | 2,4x | 69% | — | — |
| Mapa de Empresas | 24 px (h2) | 12 px | 2,0x | 30% | — | — |
| Campanhas | 24 px (h2) | 12 px | 2,0x | 32% | — | — |
| Lista de Supressão | 24 px (h1) | 12 px | 2,0x | 0% | — | — |
| Agente IA | 24 px (h2) | 14 px | 1,7x | 45% | — | — |
| Automações (Tempo Real) | 30 px (h1) | 12 px | 2,5x | 2% | 498 px | 5 |
| Workspaces | 24 px (h2) | 10 px | 2,4x | 82% | 5821 px | 0 |
| Empresas (Admin) | 24 px (h1) | 14 px | 1,7x | 0% | 252 px | 13 |
| Plataforma (Admin) | 20 px (h1) | 12 px | 1,7x | 14% | — | — |
| Enriquecimento por CNPJ | 24 px (h1) | 12 px | 2,0x | 15% | — | — |
| API & Webhooks | 24 px (h1) | 14 px | 1,7x | 51% | — | — |
| Violações de Organização | 30 px (h1) | 12 px | 2,5x | 15% | 584 px | 2 |
| RLS Discovery | 24 px (h2) | 10 px | 2,4x | 63% | — | — |
| Status do Sistema | 30 px (h1) | 10 px | 3,0x | 46% | — | — |
| Monitoramento Técnico | 30 px (h1) | 10 px | 3,0x | 70% | — | — |
| Configurações | 24 px (h2) | 12 px | 2,0x | 25% | 5240 px | 0 |
| Lixeira | 24 px (h1) | 12 px | 2,0x | 17% | — | — |
| Entrar | 30 px (h1) | 12 px | 2,5x | 33% | — | — |
| Redefinir senha | 20 px (h1) | 14 px | 1,4x | 0% | — | — |
| Pesquisa de satisfação | 16 px (h3) | 14 px | 1,1x | 11% | — | — |
| Status público | 24 px (h1) | 14 px | 1,7x | 33% | — | — |
| Central de Ajuda | 24 px (h1) | 14 px | 1,7x | 0% | — | — |
| Privacidade | 24 px (h1) | 14 px | 1,7x | 0% | — | — |
| Página não encontrada | 20 px (h1) | 14 px | 1,4x | 0% | — | — |

"—" em primeiro dado: a tela não usa tabela.

- **Controles:** 193 usos de 32 px, 136 de 28 px, 121 de 36 px, 93 de 24 px, 53 de 40 px, 24 de 48 px, 15 de 44 px. `Button` é usado 550 vezes.
- **Card:** `Card` 147 usos e a classe `glass` 245, com cantos e bordas diferentes. O título padrão tem 24 px (`src/components/ui/card.tsx:19`) e 84 de 111 usos o trocam.
- **Modal:** 47, com 29 larguras próprias e só 5 com altura máxima. **Gaveta:** 12, todas com largura própria. **Menu lateral:** 256 px aberto e 64 px recolhido (`src/components/lux/layout/Sidebar.tsx:87`).
- **Largura do conteúdo:** 31 larguras máximas distintas em 142 usos.

### 2.2 Espaços vazios e 2.3 Quebras

Medidos por tela e largura na [seção 3](#3-espaços-vazios-e-quebras).

### 2.4 Fontes

| Item | Medida | Evidência |
|---|---|---|
| Famílias | 2 (Space Grotesk na interface, JetBrains Mono em código) | `src/index.css:480`, `src/index.css:486` |
| Pesos carregados | 8 (5 + 3) | `src/index.css:1` |
| Peso 300 | 0 usos | `src/index.css:1` |
| Negrito 700 ou 900 | 139 usos em 73 arquivos; o maior concentra 20 | `src/components/lux/monitoring/JobDetailsSheet.tsx` |
| Fonte de código em número ou nome | 394 usos em 132 arquivos | `src/components/lux/settings/RLSDiscoveryView.tsx` |
| `font-display` | `swap`, correto | `src/index.css:1` |
| Avisos (toast) | saem na fonte do navegador, não na do sistema | `src/components/ui/sonner.tsx:2` |

### 2.5 Texto

13 tamanhos distintos: 12 px 1.192 · 14 px 626 · **10 px 559** · **11 px 269** · 16 px 76 · **9 px 74** · 18 px 56 · 24 px 54 · 20 px 27 · 30 px 7 · **8 px 4** · 36 px 1 · 60 px 1.

- Menos de 12 px: 906 usos em 177 arquivos. Mais concentrado em `CampaignTrackingDrawer.tsx` (27) e `JobDetailsSheet.tsx` (26).
- Altura de linha escrita à mão: 34 usos. Caixa alta: 146 em 59 arquivos. Espaçamento de letra aberto: 123 em 52.
- `tabular-nums`: só 36 usos, para um sistema cheio de números em coluna.

### 2.6 Cor

- Do tema: 5.600 usos (92%). Paleta crua (como `bg-blue-500`): 492 usos, 103 variações, 64 arquivos. Mais concentrado em `VaultCookiesPanel.tsx` (35), `LushaIntelligenceView.tsx` (35) e `WorkflowCard.tsx` (33).
- Cor escrita em hexadecimal: 22 usos em 7 arquivos. Em `hsl()`: 59 em 11.
- Texto suave com transparência: 60 usos em 42 arquivos.

**Contraste calculado por script: 12 temas (6 peles × escuro e claro), 39 pares cada, 468 combinações, 177 reprovadas**

| Par | Mínimo | Pior | Melhor | Reprovam |
|---|---|---|---|---|
| Texto sobre fundo | 4,5 | 16,61 | 18,69 | 0 de 12 |
| Texto suave sobre card | 4,5 | 5,51 | 7,49 | 0 de 12 |
| Texto suave a 60% | 4,5 | 2,48 | 3,41 | 12 de 12 |
| Texto suave a 30% | 4,5 | 1,52 | 1,74 | 12 de 12 |
| Primária como texto sobre card | 4,5 | 3,48 | 12,09 | 3 de 12 |
| Texto do botão primário | 4,5 | 3,48 | 12,80 | 3 de 12 |
| Texto do botão destrutivo | 4,5 | 2,49 | 5,72 | 7 de 12 |
| Alerta sobre card | 4,5 | 3,03 | 11,91 | 6 de 12 |
| Alerta sobre alerta a 15% | 4,5 | 2,61 | 8,67 | 6 de 12 |
| Sucesso sobre sucesso a 15% | 4,5 | 3,68 | 8,70 | 6 de 12 |
| Borda sobre card | 3,0 | 1,39 | 1,78 | 12 de 12 |

O pior caso é sempre o tema claro nos textos coloridos e a pele vermelha escura no botão destrutivo.

### 2.7 Espaçamento

Na escala: 4.413 de 5.412. Fora dela: 6 px (529), 2 px (247), 20 px (93), 10 px (82), 40 px (20), 36 px (11), 28 px (6). Arbitrários: 4.

### 2.8 Forma e movimento

- **Raios:** 8 em uso. `rounded-lg` 376, `md` 181, `full` 149, sem sufixo 137, `xl` 53, `2xl` 38, `sm` 13, `3xl` 5. `lg` e `xl` valem os mesmos 12 px.
- **Sombras:** 30 escritas à mão, além de 5 tamanhos do Tailwind.
- **Camadas:** 11 valores; 10 usos arbitrários em 8 arquivos, até 300.
- **Animação:** 27 durações distintas, de 0,1 a 25 s. `transition-all` 59 usos em 39 arquivos. Repetição sem fim: 21 em 11 arquivos. `animate-pulse` ou `ping`: 45 em 35.
- **Classes de efeito sem uso no CSS:** 8.

### 2.9 Layout

Prefixos usados: `sm:` 191, `lg:` 85, `md:` 83, `xl:` 17. Respiro da página: 16 px no celular e 24 px no computador, dobrado em Lixeira e Violações de Organização.

### 2.10 Componentes

| Padrão | Situação medida |
|---|---|
| Botão | 550 `Button` e 103 `<button>` feitos à mão em 61 arquivos |
| Tabela | 15 arquivos usam `Table`; 20 tabelas em 17 arquivos de tela são feitas à mão |
| Campo | 23 feitos à mão em 19 arquivos |
| Aviso (toast) | 2 sistemas ao mesmo tempo: 70 arquivos em um, 58 no outro |
| Cabeçalho de página | nenhum componente; 47 títulos em 43 arquivos, com 20, 24 e 30 px |
| Vazio / erro | `EmptyState` 35 usos em 27 arquivos; `DataError` 45 em 38 |
| Erro de campo | `FieldError` 24 usos, em só 2 formulários |
| Esqueleto | 2 sistemas: `Skeleton` 176 usos e `skeleton-shimmer` 14 |
| Estilo inline | 36 usos em 30 arquivos |
| `!important` no CSS | 7 linhas |

### 2.11 Ícones

Uma biblioteca só (`lucide-react`). Tamanhos: 16 px 623 · **12 px 445** · 14 px 383 · 20 px 77 · **10 px 63** · 24 px 51 · 32 px 47 · 28 px 34 · 40 px 8 · 48 px 1 · 8 px 1. Espessura alterada em 29 lugares, quase todos em gráfico.

Contagem pela classe escrita. Dentro de `Button` o componente já força 16 px (`src/components/ui/button-variants.ts:4`), então ali a classe menor é só ruído; fora dele, o ícone aparece mesmo pequeno.

### 2.12 Estados

| Componente | hover | foco | ativo | desabilitado | carregando | erro |
|---|---|---|---|---|---|---|
| `Button` | sim | sim, mas o canto muda | sim | sim, por transparência | não tem; cada tela faz o seu | não se aplica |
| `<button>` à mão (103) | 89 | só 5 próprios; o resto usa a regra global | não | varia | não | não se aplica |
| `Input`, `Textarea`, `Select` | não | sim | não se aplica | sim | não se aplica | só com classe manual |
| `Checkbox` | não | sim | sim | sim | não se aplica | não |
| `Tabs` | não | sim | sim | sim | não se aplica | não se aplica |
| Linha de tabela clicável | sim | não: não recebe foco | não | não se aplica | esqueleto em parte | sim |

### 2.13 Acessibilidade

- Imagem sem `alt`: 0. Botão só com ícone sem nome: 13. Campo sem rótulo ligado: cerca de 230 de 414.
- Elemento clicável que não recebe teclado: 9 cartões ou chips e a linha da tabela de Empresas.
- Alvo menor que 24 px em 1366 px: Oráculo 49 de 180, Stakeholders 48 de 82, Workspaces 47 de 187, Empresas 45 de 155.
- Título principal: o logotipo é um `h1` em todas as telas, e 14 telas usam `h2` no próprio título.
- `prefers-reduced-motion`: respeitado no CSS e ignorado nas animações em JavaScript (`MotionConfig`: 0 usos).

### 2.14 Textos e formatos

- Porcentagem e decimal com ponto: 90 usos de `toFixed` em 38 arquivos.
- Textos sem acento: 261 candidatos. Textos em inglês: 129 candidatos. Contagem por dicionário, inclui falsos positivos; as etapas citam só os conferidos.
- Dois nomes para a mesma coisa: Pipeline, Deals e Negócios; Score, IPC Score e Score IPC; Fila morta, DLQ e Dead Letter Queue; Organização, Org e Workspace; Raspagem, Scrape e Scraper.

---

## 3. Espaços vazios e quebras

**Rolagem lateral** é quanto a página passa da largura da tela. **Ocupação** é a parte da área útil com conteúdo, vazia / cheia: quanto menor, maior a área morta. Vermelho = precisa de etapa.

| Tela | Rolagem 375 | Rolagem 1366 | Rolagem 1920 | Ocupação 1366 (vazia / cheia) | Ocupação 1920 (vazia / cheia) | Altura em 1366 |
|---|---|---|---|---|---|---|
| Dashboard | ok | ok | ok | 62% / 62% | 48% / 50% | 3507 px |
| Analytics | 🔴 524 px | ok | ok | 46% / 50% | 37% / 38% | 2878 px |
| Configurar IPC | ok | ok | ok | 17% / 35% | 8% / 29% | 1096 px |
| Empresas | 🔴 100 px | 🔴 297 px (599 com texto longo) | 🔴 até 45 px com texto longo | 31% / 63% | 16% / 57% | 1878 px |
| Sinais de intenção | ok | ok | ok | 34% / 51% | 20% / 44% | 4774 px |
| Stakeholders | ok | ok | ok | 24% / 55% | 15% / 44% | 2006 px |
| Oráculo | 🔴 343 px (360 com texto longo) | 🔴 24 px | ok | 49% / 60% | 41% / 60% | 3667 px |
| Fornecedores e Transportadoras | 🔴 59 px (1001 com texto longo) | ok | ok | 22% / 61% | 13% / 41% | 2195 px |
| Pipeline | 🔴 217 px | ok | ok | 37% / 69% | 23% / 59% | 1272 px |
| Workflows | ok | ok | ok | 17% / 81% | 11% / 86% | 3155 px |
| Google Maps | ok | ok | ok | 28% / 28% | 17% / 17% | 768 px |
| Resultados de raspagem | ok | ok | ok | 29% / 36% | 17% / 26% | 2685 px |
| Mapa de Empresas | ok | ok | ok | 30% / 33% | 20% / 21% | 935 px |
| Campanhas | 🔴 696 px (735 com texto longo) | 🔴 até 8 px com texto longo | ok | 19% / 45% | 10% / 43% | 7315 px |
| Lista de Supressão | ok | ok | ok | 15% / 46% | 9% / 32% | 2260 px |
| Agente IA | ok | ok | ok | 20% / 31% | 9% / 18% | 768 px |
| Automações (Tempo Real) | 🔴 93 px (100 com texto longo) | ok | ok | 28% / 61% | 15% / 57% | 914 px |
| Workspaces | ok | ok | ok | 49% / 32% | 40% / 23% | 6303 px |
| Empresas (Admin) | ok | ok | ok | 24% / 71% | 12% / 53% | 1471 px |
| Plataforma (Admin) | ok | ok | ok | 36% / 30% | 27% / 20% | 1864 px |
| Enriquecimento por CNPJ | ok | ok | ok | 45% / 45% | 29% / 28% | 3883 px |
| API & Webhooks | 🔴 575 px | ok | ok | 35% / 51% | 22% / 33% | 768 px |
| Violações de Organização | ok | ok | ok | 54% / 60% | 38% / 59% | 3847 px |
| RLS Discovery | 🔴 64 px | ok | ok | 44% / 44% | 50% / 50% | 2113 px |
| Status do Sistema | 🔴 10 px (29 com texto longo) | ok | ok | 52% / 58% | 41% / 48% | 1299 px |
| Monitoramento Técnico | 🔴 até 863 px com texto longo | ok | ok | 68% / 66% | 59% / 57% | 1574 px |
| Configurações | 🔴 234 px | 🔴 até 4 px com texto longo | ok | 51% / 51% | 50% / 50% | 9412 px |
| Lixeira | 🔴 927 px | 🔴 347 px | 🔴 70 px | 25% / 55% | 13% / 27% | 841 px |
| Entrar | ok | ok | ok | — / 100% | — / 100% | 825 px |
| Redefinir senha | ok | ok | ok | — / 6% | — / 2% | 768 px |
| Pesquisa de satisfação | ok | ok | ok | — / 15% | — / 7% | 768 px |
| Status público | ok | ok | ok | — / 27% | — / 15% | 822 px |
| Central de Ajuda | ok | ok | ok | — / 49% | — / 37% | 2122 px |
| Privacidade | ok | ok | ok | — / 49% | — / 35% | 1709 px |
| Painel incorporado | ok | ok | ok | — / 7% | — / 4% | 768 px |
| Página não encontrada | ok | ok | ok | — / 8% | — / 4% | 768 px |

### 3.1 O que se vê em cada largura

| Tela | 375 px | 1366 px | 1920 px |
|---|---|---|---|
| Empresas | quebra: página 100 px mais larga; primeiro dado em y=533; Score fora da vista | quebra: 297 px para fora; linha de 85 px; 5 de 20 linhas visíveis | ok com dados (11 de 20 linhas); quebra de 45 px com texto longo |
| Empresas: detalhe da empresa | quebra: grade e botões cortados à direita | quebra: abas cerca de 113 px para fora do modal | NÃO VERIFICADO: sem captura do modal nesta largura |
| Empresas: Nova e Editar empresa | NÃO VERIFICADO: modal de empresa não visto nesta largura | quebra: mais alto que 768 px, título e botão cortados | NÃO VERIFICADO: sem captura do modal nesta largura |
| Stakeholders | vazio: primeiro contato depois de 800 px; página de 5.803 px | ok na largura; nome cortado em cards de 264 px | vazio: e-mail cortado em 120 px com cerca de 200 px livres no card |
| Sinais de intenção | quebra: selo cerca de 4 px fora do card; página de 6.192 px | quebra de texto (?? Alta, M?dia); cerca de 3 sinais por tela | vazio: mais de 1.100 px livres à direita de cada linha |
| Mapa de Empresas | ok na largura; mapa começa em y=513 de 812 | vazio: mapa começa em y=450, 318 px visíveis | ok; filtros esticados em campos de até 1.580 px |
| Resultados de raspagem | vazio: buraco ao lado de Pendentes; primeiro registro em cerca de y=623 | ok na largura; linha de 76 px, 5 registros visíveis | vazio: mais de 1.100 px entre o nome e o status |
| Google Maps | Sem rolagem lateral; Offline (DB) quebra em 2 linhas e a descrição do interruptor aparece pela metade | Cabe na tela; indicadores e cartões da API ocupam o topo antes da lista | Só 17% da área ocupada e 519 px livres abaixo da lista vazia |
| Oráculo | Rolagem lateral de 343 px, campo do LinkedIn com cerca de 57 px e abas cortadas | Rolagem lateral de 24 px pelo filtro de datas; primeiro resultado em y=1904 | Sem rolagem lateral, com blocos de alturas diferentes e botão no meio |
| Fornecedores e Transportadoras | Rolagem lateral de 59 px (1001 px com texto longo) e ícone do título amassado | Sem rolagem lateral; a quarta aba cai para a segunda linha | Cartões de sincronização muito largos para pouco texto |
| Automações (Tempo Real) | Rolagem lateral de 93 px pelas abas, selo em 2 linhas e primeira linha em y=937 | 5 de 30 empresas visíveis | Lista presa em 420 px com cerca de 190 px livres embaixo |
| Lista de Supressão | E-mail cortado em 124 de 220 px, linhas altas e botão reduzido a um + | Boa leitura, linhas de 65 px; com texto longo selo quebrado e lixeira estreita | Selo e lixeira longe do e-mail, a mais de 1100 px |
| Enriquecimento por CNPJ | Sem rolagem lateral, com 6384 px de altura | 3883 px de altura; Uso e fila em y=3665 | Coluna central com 28% de ocupação, aceitável para configuração |
| Dashboard | Sem rolagem lateral, mas a página tem 6.618px, a tabela de empresas perde a coluna do nome e o editor de preços corta os botões de salvar | Cartões de indicador com alturas de 152 a 212px, valor de receita colado na borda, nomes de provedor somem no editor de preços | Grande área vazia de cerca de 1.070px sob Automações e cabeçalho da tabela desalinhado dos dados |
| Casca do sistema (menu, cabeçalho, barra inferior, busca, atalhos, novidades, notificações, tema, conta) | Menu e busca funcionam; botão do menu com 20px e, em Notificações, lixeira sob o X | Dois itens do menu quebram em 2 linhas centralizadas; em Notificações o X cobre a lixeira; janela de atalhos mostra 9 de 17 e corta a última linha | Mesmos itens quebrados; sobra espaço no cabeçalho sem prejuízo |
| Entrada | Boa: tudo cabe em 812px, campos e botões de 44px | Página de 825px em 768: o botão de demonstração fica cortado e mais largo que o cartão | Botão de demonstração 34px mais largo que o cartão de cada lado |
| Autorização de aplicativo | Captura mostra o login | Captura mostra o login | Captura mostra o login (medições iguais às do login) |
| Redefinir senha | Boa: cartão dentro da margem e botão de 44px | Boa: cartão centralizado de 384px | Boa: mesmo cartão centralizado |
| Convite | Captura mostra o login | Captura mostra o login | Captura mostra o login (medições iguais às do login) |
| Pesquisa de satisfação | Notas com 21px de largura, o 10 encosta na borda | Boa: 11 notas em uma linha com 36px de largura | Boa: cartão de 512px centralizado |
| Status da plataforma | Boa: sem rolagem lateral, 842px de altura | Boa hierarquia; data crua sob a faixa de disponibilidade | Coluna de 768px centralizada, adequada |
| Central de Ajuda | Boa: filtros quebram em 3 linhas sem cortar | Boa: coluna de 768px, artigos em lista | Boa: mesma coluna centralizada |
| Política de privacidade | Boa: leitura confortável, sem rolagem lateral | Boa: coluna de 768px | Boa: coluna centralizada |
| Painel incorporado | Aviso legível dentro da margem | Aviso no topo, resto da página vazio | Aviso no topo, resto da página vazio |
| Página não encontrada | Boa: cartão e botões dentro da margem | Boa: cartão centralizado de 448px | Boa: mesmo cartão centralizado |
| Falhas (ErrorBoundary e FalhaDaTela) | Sem captura | Sem captura | Sem captura |
| Pipeline | quebra: a página rola 217 px para o lado e "Novo Negócio" fica fora da tela | quebra: linha de totais partida em 3 linhas, quadro começa em y=300 e mostra 3,5 colunas | vazio: cerca de 128 px sem uso à direita; sem negócios, 587 px vazios embaixo |
| Campanhas | quebra: a página rola 696 px para o lado e só "Editar" fica visível | quebra: nome espremido em cerca de 55 px, em 3 linhas; cerca de 2 campanhas por tela | vazio: 4 números pequenos espalhados por 1575 px |
| Workflows | ok: sem rolagem lateral, mas a linha de ícones vazia deixa um buraco acima do nome | ok: 5 workflows visíveis, primeiro em y=267, com nomes desalinhados em 4 posições | vazio: nada entre o nome e o selo; lista vazia ocupa 11% da área |
| Configurar IPC | ok: sem rolagem lateral; critérios só a partir de y=602 | ok: grade de 2 colunas alinhada; critérios só a partir de y=430 | ok: controles esticados a 758 px e o quinto cartão sozinho na linha; vazio ocupa 8% |
| Agente IA | quebra: "Primeiros passos" cobre o campo de texto na conta nova; dica do campo cortada | ok: coluna de leitura de 768 px; caixa termina 87 px antes do fundo | ok: coluna central mantida em 768 px |
| Analytics | quebra: 524 px de rolagem lateral; primeira linha de dados em y=835 | quebra: NaN no funil; primeira linha de tabela em y=441 (limite 300); página de 2.878 px | vazio: 37% de ocupação sem dados |
| Configurações | quebra: 234 px de rolagem lateral pelas abas | quebra: 249 px de rolagem lateral em Segurança com texto longo; aba Conta com 9.412 px de altura | ok |
| API & Webhooks | quebra: só 3 das 7 abas alcançáveis; linha de e-mail ilegível | quebra: e-mail da conta em 57 a 134 de 192 px | ok |
| Workspaces | quebra: nome do membro coberto e botões de convite cortados | ok, mas longa: 6.303 px com 30 convites | vazio: 23% de ocupação |
| Lixeira | quebra: 927 px de rolagem lateral | quebra: 347 px de rolagem lateral pelas 12 abas | quebra: 70 px de rolagem lateral |
| Violações de Organização | ok, mas longa: primeira linha em y=1.008 | primeira linha em y=584 (limite 300); 2 linhas visíveis de 50 | ok: 7 linhas visíveis de 50 |
| RLS Discovery | quebra: 64 px de rolagem lateral | ok | ok |
| Status do Sistema | quebra: 10 px de rolagem lateral (29 px com texto longo) | vazio: cerca de 270 px sem conteúdo sob o gráfico; nome da fonte cortado em 13 de 92 px | vazio: mesmo vão sob o gráfico; 48% de ocupação |
| Plataforma (Admin) | ok | ok: 30% de ocupação em coluna de 896 px | vazio: 20% de ocupação |
| Empresas (Admin) | ok: tabela rola dentro do cartão, com 3 de 7 colunas visíveis | ok: primeira linha em y=252 e 13 linhas visíveis | ok: 21 linhas visíveis |
| Monitoramento: Status Automações | quebra: 863 px de sobra lateral com texto longo; painel começa em y=890 | quebra: 1610 px da lista de execuções inacessíveis | quebra: sem margem e mesma lista cortada |
| Monitoramento: Execuções | ok na largura (sobra 0), com 3786 px de altura e painel em y=890 | quebra: alturas de 258 e 210 px na mesma linha com texto longo | quebra: sem margem lateral |
| Monitoramento: Trilha de Auditoria | ok na largura da página; a lista interna corta 116 px à direita | quebra: filtro solto na segunda linha | ok, fora a falta de margem |
| Monitoramento: Erros do Cliente | ok (sobra 0), 1069 px de painel | ok, com o período cortado em "Últimos 7..." | ok, fora a falta de margem |
| Monitoramento: Saúde do Banco | quebra: 37 px de sobra lateral no cartão da fila de falhas | ok, 2208 px de altura | ok, fora a falta de margem |
| Monitoramento: Recuperação & DR | ok (sobra 0), só carregando ou erro vistos | vazio: a captura ficou no carregamento | vazio: a captura ficou no carregamento, 150 px de painel |
| Monitoramento: Fila de Scraping | quebra: 14 px de sobra lateral e 8075 px de altura | quebra: 6652 px de altura e erros cortados sem reticências | quebra: 6226 px de painel |
| Monitoramento: Particionamento | ok na largura; 9030 px de altura | quebra: recomendações com 2448 px em caixa de 320 px sem rolagem | quebra: mesma lista cortada |
| Monitoramento: Simulador de Falhas | quebra leve: 4 px de sobra lateral | vazio: dois cartões só com instrução | vazio: os mesmos dois cartões em 1920 px |
| Monitoramento: Disjuntores | quebra: título do histórico em 3 linhas e cartões cortados (1816 em 568 px) | quebra: cartões cortados em 538 px | quebra: mesma área cortada |
| Monitoramento: Latência | ok (sobra 0), 1499 px de painel | ok, com ponto do minigráfico deformado | ok, com a mesma deformação maior |
| Monitoramento: Auditoria de Execução | quebra: 8469 px de conteúdo em 512 px | quebra: 4500 px de conteúdo em 512 px, sem rolagem | quebra: mesma lista cortada |
| Monitoramento: Cookies do Vault | ok (sobra 0), 1387 px de painel | ok, 1147 px | ok, fora a falta de margem |
| Monitoramento: Proxies | ok na largura da página (sobra 0) | ok: 4 linhas de 61 px a partir de y=488 | ok, com muito espaço entre colunas |
| Monitoramento: Triagem DLQ | quebra: 124 px de sobra lateral, botão principal fora da tela | ok: 5 linhas de 55 px visíveis | ok, fora a falta de margem |
| Monitoramento: Incidentes | ok na largura (sobra 0) | ok, tela curta de 768 px | ok, fora a falta de margem |
| Monitoramento: Latência Motor | vazio: 194 px de painel | vazio: 158 px, sem dados na captura | vazio: 158 px |
| Monitoramento: Rate Limits | quebra: a página cai | quebra: a página cai | quebra: a página cai |
| Monitoramento: Resiliência | ok na largura; tabela interna de 725 px em 325 px | quebra: eixo do gráfico ilegível sob a legenda | ok na largura (1904 px de painel); gráfico não visto nessa largura |
| Monitoramento: Auto-Tuner | ok (sobra 0), 1437 px de painel | ok, com cerca de 1040 px vazios entre data e selo | ok, com vazio ainda maior |
| Monitoramento: Chaos | ok (sobra 0) | ok, 888 px | ok, fora a falta de margem |
| Monitoramento: Monte Carlo | quebra: página com 505 px por causa da tabela | ok, 915 px | ok, fora a falta de margem |
| Monitoramento: Web Scrape | quebra: página com 424 px, botão e selos cortados | quebra: botão de 876 px sozinho na segunda linha | quebra: mesmo botão esticado, em proporção maior |
| Monitoramento: Instagram | ok na largura; 7270 px de painel | ok na largura; 5588 px, primeira linha da tabela em y=1477 | ok na largura; 5222 px de painel |
| Monitoramento: DLQ Replay | ok (sobra 0), 2791 px de painel | ok, primeira linha da tabela em y=787 | ok, 2053 px de painel |
| Monitoramento: Histórico QA | quebra: página com 470 px por causa dos filtros | ok na largura; 2940 px, tabela em y=1242 | ok na largura; 2558 px de painel |
| Monitoramento: Reaper | quebra: a página cai | quebra: a página cai com dados; abre no modo erro | quebra: a página cai |
| Monitoramento: SLA | quebra: página com 553 px, a maior sobra com dados comuns | ok na largura; 5 cartões somam 4785 px | ok na largura; 4403 px de painel |
| Monitoramento: Lusha × Apollo | ok na página (sobra 0); tabela rola dentro do bloco | ok, 1056 px | ok, fora a falta de margem |
| Monitoramento: Rotinas HTTP | ok (sobra 0), 4794 px de painel | ok na largura; 3816 px | ok na largura; 3414 px de painel |

### 3.2 Padrões que se repetem

- **Abas:** a lista de abas não rola dentro dela, empurra a página (E001).
- **Cabeçalho com ações em uma linha só:** Empresas, Pipeline e Campanhas empurram o botão principal para fora no celular.
- **Estado vazio alto demais:** ícone em caixa de 80 px, respiro de 80 px em cima e embaixo e 4 animações que não param (E076).
- **Barra inferior do celular:** cobre o fim da página, porque a barra tem 65 px e a folga é de 64 (E004).
- **Modal sem altura máxima:** 42 de 47 podem passar da altura do notebook (E072).

---

## 4. Percurso das tarefas

As quatro perguntas, a cada passo: **1** a pessoa sabe o que fazer? **2** enxerga onde clicar? **3** entende que o controle faz o que ela quer? **4** vê que deu certo? "Não" traz a causa visual e a etapa.

### SDR / vendedor

| Tarefa e passo | 1 | 2 | 3 | 4 | Causa do "não" e etapa |
|---|---|---|---|---|---|
| Ver o que exige ação: abrir o Dashboard | sim | não | sim | não | O primeiro indicador só aparece a 327 px do topo; falha de consulta vira carregamento sem fim (E118, E124) |
| Achar empresa: buscar e filtrar | sim | sim | sim | sim | Entre 768 e 1023 px o filtro não abre (E008) |
| Achar empresa: comparar notas na lista | sim | **não** | sim | sim | Nota fora da tela em 1366 px; linha de 85 px (E006, E086) |
| Abrir o detalhe da empresa | sim | não | sim | sim | A linha não abre por teclado; 8 abas passam da janela (BL, E009) |
| Qualificar: ordenar por nota | não | não | sim | sim | O cabeçalho da tabela não ordena; o controle fica longe (E097) |
| Cadastrar empresa | sim | **não** | sim | sim | Modal mais alto que o notebook corta título e botão de salvar (E018) |
| Trazer empresas: nova raspagem | sim | sim | não | não | Termos em inglês; zeros quando a leitura falha (BL, BL) |
| Importar os resultados | sim | sim | não | sim | "jobs", "Raw data" e estados crus (E103) |
| Achar o decisor no Oráculo | sim | **não** | não | não | Botão no meio do formulário; não separa o que é gratuito do que gasta crédito; resultado a 1.904 px do topo (BL, E137) |
| Abordar: criar campanha | sim | não | sim | sim | Botão fora da tela no celular; janela sem rodapé fixo (E013, E089) |
| Enviar campanha | sim | sim | sim | **não** | Dispara no primeiro clique e todos os botões giram juntos (E111) |
| Avançar negócio: achar o card | sim | sim | sim | sim | No celular, o valor total do funil se parte em até 9 linhas (E012) |
| Abrir o negócio | sim | sim | não | sim | Abre com o nome selecionado: digitar apaga (E084) |
| Reagir a sinal | sim | sim | não | sim | A força do sinal aparece como "?" (E010) |

### Gestor

| Tarefa e passo | 1 | 2 | 3 | 4 | Causa do "não" e etapa |
|---|---|---|---|---|---|
| Ler o resultado no Dashboard | sim | sim | não | não | Cartões em inglês; valor de receita encosta na borda (E134, E022) |
| Conferir conversão no Analytics | sim | não | **não** | sim | "NaN" impresso no funil; cor invertida nas coortes (E024, E025) |
| Conferir metas | sim | sim | sim | não | Apaga sem confirmar; falha parece lista vazia (BL, BL) |
| Revisar o funil no Pipeline | sim | não | sim | não | Quadro sem altura limite; 0 enquanto carrega (E088, E109) |
| Acompanhar campanha | sim | não | não | sim | 8 botões espremem o nome em 55 px; rastreio em inglês (E019, BL) |
| Ajustar o IPC | sim | não | sim | não | No celular a barra de salvar fica atrás do menu; erro igual a tela vazia (BL, E115) |
| Criar workflow | não | não | sim | sim | Etapas repetidas três vezes e botão final escondido (E091) |

### Administrador

| Tarefa e passo | 1 | 2 | 3 | 4 | Causa do "não" e etapa |
|---|---|---|---|---|---|
| Convidar e definir papel | sim | não | sim | sim | No celular, nome do membro e botões do convite somem (E028, E029) |
| Gerar chave de API | sim | sim | sim | não | Falha na lista parece "nenhuma chave" (BL) |
| Ver se o sistema está no ar | sim | sim | **não** | não | "Sem dados" quando a leitura falhou; cor fixa (BL, BL) |
| Destravar fila | não | não | não | não | 30 abas em 4 linhas; erro parece fila vazia; expurgo sem confirmação (BL, BL, BL) |
| Recuperar item da Lixeira | sim | **não** | sim | não | 12 abas passam 347 px da tela em 1366 px (E026) |

### Leitor

| Tarefa e passo | 1 | 2 | 3 | 4 | Causa do "não" e etapa |
|---|---|---|---|---|---|
| Consultar empresa | sim | não | sim | sim | As mesmas causas da lista de Empresas (E006) |
| Consultar resultado | sim | sim | não | sim | As mesmas causas do Dashboard e do Analytics (E024) |

### Navegação

- **Onde estou:** o item ativo do menu é claro. O caminho no topo (breadcrumb) aparece cortado em 1366 px.
- **Voltar:** leva sempre ao topo da tela; filtro e página não ficam no endereço. Mudar isso altera comportamento e está em "Propostas".
- **Modal:** fecha no Esc e devolve o foco nas telas testadas. Em algumas capturas de API & Webhooks o resultado variou: não confirmado.
- **Endereço reflete a aba:** não. Está em "Propostas".
- **Confirmação antes de apagar:** existe em parte; as ações sem ela estão nas etapas da onda 7.


---

## 5. Achados por tela

Nota de 0 a 10 por tela, o que salta primeiro e as etapas que tratam. `BL` = backlog.

### Empresas, contatos e sinais

| Tela | Nota | O que salta primeiro | Avaliação |
|---|---|---|---|
| Empresas | 4,5 | O funil colorido e o botão amarelo Nova Empresa, antes da tabela | Tem tudo o que o vendedor precisa, mas a nota, que é a informação central, some no notebook e no celular. |
| Empresas: detalhe da empresa | 5 | A caixa do Score colada no X | Conteúdo rico, mas com abas fora da janela, altura que pula e termos em inglês. |
| Empresas: Nova e Editar empresa | 4 | Os campos em degraus; o botão de salvar fica cortado | A busca por CNPJ ajuda, mas o formulário não cabe no notebook. |
| Stakeholders | 5,5 | Os avatares vermelhos e os 4 cards de topo | Boa ideia de cards, mas nome e e-mail, os dois dados que importam, são os que aparecem cortados. |
| Sinais de intenção | 4 | Os três cards com número repetido e os textos com ? | O agrupamento por empresa é bom, mas o texto corrompido tira a confiança na tela. |
| Mapa de Empresas | 5 | O painel de filtros e o botão Filtros amarelo | O mapa é coadjuvante da própria tela, e erro e vazio são idênticos. |
| Resultados de raspagem | 5,5 | Os três números de topo | Estável e com bom estado de erro, mas a ação de converter fica escondida dentro de cada linha e a linguagem é técnica. |

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E006 | Conter a tabela de Empresas para Score, Status e ações voltarem à tela | Em Empresas a 1366 px a página fica 297 px mais larga que a tela (599 px com textos longos) e as colunas Score, Status e ações saem pela direita. | `src/components/lux/CompaniesView.tsx:616` | A |
| E007 | Quebrar em linhas os botões do cabeçalho de Empresas no celular | Em Empresas a 375 px a página fica com 475 px de largura (rolagem lateral 100) porque o grupo de botões não quebra linha, e "Nova Empresa" sai cortado. | `src/components/lux/CompaniesView.tsx:567` | A |
| E008 | Devolver os filtros de Empresas entre 768 e 1023 px | Em Empresas, de 768 a 1023 px, o conteúdo dos filtros não aparece nem abre: a versão fixa exige 1024 px e a versão recolhível só funciona abaixo de 768 px. NÃO VERIFICADO VISUALMENTE | `src/components/lux/CompanyFilters.tsx:275` | A |
| E009 | Fazer as 8 abas do detalhe da empresa caberem no modal | No detalhe da empresa a 1366 px as 8 abas terminam em cerca de x=1180 e o modal acaba em 1067, deixando "Consentimento" uns 113 px para fora, sobre a página. | `src/components/lux/CompanyDetailModal.tsx:319` | A |
| E010 | Trocar os símbolos corrompidos "?" em Sinais de intenção e na linha do tempo | Em Sinais de intenção a lista mostra texto corrompido em toda empresa: "?? Alta", "M?dia", "3 sinals ? 2 fortes ? mais recente" e "com sinal ? clique". | `src/components/lux/IntentSignalsView.tsx:495` | A |
| E018 | Limitar a altura dos modais Nova empresa e Editar empresa | Em 1366x768 os modais Nova empresa e Editar empresa são mais altos que a tela: o título encosta em y=0 e o botão de salvar fica cortado em y=768. | `src/components/lux/AddCompanyDialog.tsx:182` | A |
| E023 | Corrigir o plural "avaliaçãoões" na aba Google | Na aba Google do detalhe da empresa, com mais de uma avaliação o título mostra "10 AVALIAÇÃOÕES". | `src/components/lux/CompanyReviewsList.tsx:218` | M |
| E083 | Mostrar o e-mail inteiro no card de stakeholder quando há espaço | Em Stakeholders a 1920 px o e-mail é cortado em 120 px fixos, embora o card tenha 448 px e sobrem cerca de 200 px na linha. | `src/components/lux/stakeholders/StakeholderCard.tsx:141` | A |
| E086 | Reduzir a linha da tabela de Empresas de 85 para 48 px | Em Empresas a 1366 px cada linha mede 85 px e só 5 das 20 linhas aparecem na primeira tela; em 1920 mede 66 px e aparecem 11. | `src/components/lux/companies/CompanyTableRow.tsx:78` | A |
| E087 | Compactar cada sinal para caber mais que 3 por tela | Em Sinais de intenção a 1366 px cada sinal ocupa cerca de 117 px em 4 linhas, só uns 3 cabem na primeira tela e a página chega a 4.774 px; em 1920 sobram mais de 1.100 px vazios à direita da linha. | `src/components/lux/IntentSignalsView.tsx:583` | A |
| E092 | Compactar o funil acima da tabela de Empresas | Em Empresas o funil de ciclo de vida ocupa cerca de 100 px e o primeiro dado só começa em y=350 a 1366 px, contra a meta de 300. | `src/components/lux/CompaniesView.tsx:617` | M |
| E093 | Separar o botão de fechar da caixa do Score no detalhe da empresa | No detalhe da empresa a 1366 px a caixa do Score vai até x=1042 e o X de fechar começa em x=1042, sem nenhum espaço. | `src/components/lux/CompanyDetailModal.tsx:227` | M |
| E094 | Fixar a altura do detalhe da empresa ao trocar de aba | No detalhe da empresa a 1366 px o modal muda de cerca de 690 px (Sinais, Google) para 455 px (Contatos), e as abas mudam de lugar a cada clique. | `src/components/lux/CompanyDetailModal.tsx:224` | M |
| E095 | Alinhar os campos lado a lado no cadastro de empresa | Em Nova empresa e Editar empresa os campos da mesma fileira ficam desalinhados cerca de 10 px, porque só parte dos rótulos usa layout em bloco. | `src/components/lux/AddCompanyDialog.tsx:191` | M |
| E096 | Alinhar à esquerda as opções longas dos filtros | Em Stakeholders a 1366 px, com texto longo, opções de filtro com texto longo quebram centralizadas e o ícone encolhe; as facetas de Empresas usam o mesmo padrão de botão sem alinhamento. | `src/components/lux/StakeholderFinderView.tsx:419` | M |
| E097 | Levar a ordenação de Empresas para o cabeçalho da tabela | Em Empresas a ordenação são 3 botões de texto de 10 px e 23 px de altura, soltos acima da tabela à direita; em 1366 px saem da tela, e os cabeçalhos não ordenam nem indicam a ordem. | `src/components/lux/CompaniesView.tsx:638` | M |
| E103 | Compactar a lista de Resultados de raspagem e trocar os termos técnicos | Em Resultados de raspagem a 1366 px cada registro ocupa 76 px e só 5 aparecem, com o mesmo ícone repetido em todas as linhas; ao abrir um registro o título é "Raw data", e os filtros falam em "jobs". | `src/components/lux/ScrapeResultsView.tsx:445` | M |
| E106 | Não mostrar zero enquanto carrega ou quando dá erro | Em Stakeholders, Mapa de Empresas e Resultados de raspagem os totais mostram 0 durante o carregamento e no erro; em Sinais de intenção os 3 cards mostram 0 no erro. | `src/components/lux/StakeholderFinderView.tsx:347` | A |
| E107 | Avisar quando o mapa falha ou não tem empresas | Em Mapa de Empresas a 1366 px o erro é igual à tela vazia: um retângulo cinza com "0 de 0 empresas no mapa", sem mensagem, sem tentar de novo e sem próximo passo. | `src/components/lux/CompaniesMapView.tsx:55` | A |
| E108 | Oferecer a ação certa quando não há empresas | Em Empresas vazia, sem nenhum filtro ligado, a tela diz "Tente ajustar os filtros" e oferece "Limpar filtros"; Stakeholders e Resultados de raspagem vazias não oferecem ação nenhuma. | `src/components/lux/CompaniesView.tsx:696` | A |
| E129 | Ligar os rótulos aos campos nos formulários de empresa e de sinal | Nova empresa, Editar empresa e Sinais de intenção têm 34 rótulos e nenhum está ligado ao seu campo. NÃO VERIFICADO VISUALMENTE | `src/components/lux/AddCompanyDialog.tsx:191` | M |
| E132 | Mostrar nome e Score lado a lado na lista de Empresas do celular | Em Empresas a 375 px caixa de seleção, estrela e ícone gastam cerca de 130 px antes do nome, e o Score fica fora da área visível à direita. | `src/components/lux/companies/CompanyTableRow.tsx:72` | A |
| E140 | Formatar o faturamento em reais no detalhe da empresa | No detalhe da empresa o faturamento aparece cru, como "12500.5" e "987654321.55", ao lado de um ícone de cifrão. | `src/components/lux/CompanyDetailModal.tsx:285` | M |
| E141 | Traduzir e acentuar os painéis do detalhe da empresa | O detalhe da empresa abre em Sinais com títulos em inglês e sem acento: "Firmographics", "Funding", "Headcount", "Empresa-mae", "grupo economico", "Timeline", "Tech Stack", "nao tem perfil". | `src/components/lux/company-detail/FirmographicsPanel.tsx:141` | M |
| E142 | Ajustar os cards de intenção no celular e tirar o número repetido | Em Sinais de intenção a 375 px os 3 cards ficam em 3 colunas fixas e o selo de contagem vaza cerca de 4 px da borda; em toda largura o mesmo número aparece duas vezes no card. | `src/components/lux/IntentSignalsView.tsx:473` | M |
| E143 | Fechar o buraco dos cards e filtros de Resultados de raspagem no celular | Em Resultados de raspagem a 375 px 3 cards em 2 colunas deixam um vão ao lado de Pendentes, as listas têm larguras fixas de 200 e 160 px, e o primeiro registro só começa em cerca de y=623 de 812. | `src/components/lux/ScrapeResultsView.tsx:330` | M |
| BL | Liberar largura para o nome no card de stakeholder | Em Stakeholders a 1366 px o card de 264 px corta o nome ("Mariana Albuqu…") sem dica, porque o avatar e a coluna de lápis, score e seta tomam cerca de 100 px; com departamento longo o selo quebra em 3 linhas. | `src/components/lux/stakeholders/StakeholderCard.tsx:84` | M |
| BL | Recolher os filtros de Stakeholders no celular | Em Stakeholders a 375 px 4 cards e um painel de filtros sempre aberto de cerca de 310 px vêm antes da lista, e o primeiro contato só aparece depois de 800 px, fora da primeira tela. | `src/components/lux/StakeholderFinderView.tsx:402` | M |
| BL | Subir o mapa e deixar a legenda sempre visível | Em Mapa de Empresas a 1366x768 o painel de filtros aberto ocupa 280 px e o mapa só começa em y=450, com 318 px visíveis; a legenda das cores fica dentro do painel e some quando ele é fechado. | `src/components/lux/CompaniesMapView.tsx:45` | M |
| BL | Manter cabeçalho e filtros de Empresas ao carregar e no erro | Em Empresas o carregamento mostra 4 cards e um gráfico, que não existem na tela, e o erro apaga título, botões e filtros, deixando cerca de 470 px vazios. | `src/components/lux/CompaniesView.tsx:554` | M |
| BL | Tornar seleção, favorito e chips de Empresas acessíveis por teclado | Em Empresas há 22 controles sem nome, a estrela é uma célula clicável sem botão, os chips de filtro são selos clicáveis e a linha que abre o detalhe não recebe foco. | `src/components/lux/companies/CompanyTableRow.tsx:73` | M |
| BL | Unificar nomes de tela, de fonte e contagens de Empresas e contatos | Em Empresas o título é "Empresas Identificadas", a fonte aparece como `google_maps` e a contagem se repete duas vezes sem separador de milhar; em Stakeholders o título é "Stakeholder Finder" e o alternador diz "Grid". | `src/components/lux/CompaniesView.tsx:561` | M |

### Pipeline, Campanhas, Workflows, IPC e Agente IA

| Tela | Nota | O que salta primeiro | Avaliação |
|---|---|---|---|
| Pipeline | 5 | Os valores em amarelo com brilho de cada cartão; deveria ser a etapa com o total e o nome do negócio | O quadro por etapas é a escolha certa e o cartão traz o essencial. Perde pelo topo quebrado, pela altura sem limite e pelo detalhe que abre com o nome selecionado. |
| Campanhas | 4 | Vários "Enviar agora" amarelos, um por campanha ativa; deveria ser o nome e o desempenho da campanha | É a tela com mais quebra visível do grupo, por causa dos 8 botões em linha. O esqueleto da lista e o estado vazio com botão são bons e servem de modelo para Workflows. |
| Workflows | 5 | Os 4 indicadores grandes; deveria ser a situação e a última execução de cada workflow | Lista limpa e legível, mas esconde o que importa (última execução) dentro do cartão. A janela de criação repete as etapas e esconde o botão final. O cartão aberto foi avaliado só pelo código, pois a captura falhou. |
| Configurar IPC | 6 | O número 69 de "Peso médio", que não ajuda a decidir; deveriam ser os critérios | A melhor proporção do grupo e consistente no tema claro. Falham o estado de erro, igual ao vazio, a ordem dos blocos e os textos sem acento. |
| Agente IA | 5 | Os balões amarelos das perguntas da própria pessoa; deveria ser a última resposta do agente | Largura de leitura e campo sempre no rodapé estão certos. Abre no começo do histórico, não mostra erro e apaga tudo com um clique. |

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E011 | Quebrar em linhas os botões do topo do Pipeline no celular | Em 375 px a barra de ações do Pipeline não quebra linha e alarga a página em 217 px (rolagem lateral=217, conteúdo com 592 px), mesmo sem nenhum negócio. | `src/components/lux/DealsView.tsx:147` | A |
| E012 | Arrumar a linha de totais do Pipeline que se parte em colunas | O resumo "negócios, Total, Ponderado" é um flex com texto solto, então cada trecho vira uma coluna e quebra por conta própria: em 375 px chega a 9 linhas e, em 1366 px, vira 3 colunas de até 3 linhas quando há várias moedas, empurrando o quadro para baixo. | `src/components/lux/DealsView.tsx:132` | A |
| E013 | Quebrar em linhas o topo de Campanhas no celular | Em 375 px o conjunto Campanhas, Templates e "Nova Campanha" não quebra e estoura 38 px, mesmo com a lista vazia (rolagem lateral=38). | `src/components/lux/CampaignsView.tsx:338` | A |
| E014 | Impedir que "Primeiros passos" cubra o campo do Agente IA | O cartão flutuante "Primeiros passos" (304 px de largura) cobre o botão "Enviar" em 1366 px e, em 375 px, também quase todo o campo de texto e metade da saudação. | `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx:21` | A |
| E019 | Separar nome e ações no cartão da campanha | No cartão de Campanhas os até 8 botões não quebram linha: em 1366 px o nome fica com cerca de 55 px e se parte em 3 linhas (7 no nome longo), e em 375 px a página estoura 696 px. | `src/components/lux/CampaignsView.tsx:495` | A |
| E084 | Abrir o detalhe do negócio sem selecionar o nome | Ao abrir o detalhe, o foco cai no campo do título com 100% do texto selecionado, e o campo salva sozinho ao sair. | `src/components/lux/deals/DealDetailDrawer.tsx:97` | A |
| E085 | Abrir a conversa do Agente IA na última mensagem | A conversa abre no topo: com 30 mensagens em 1366x768 aparecem as 5 primeiras de 2655 px de histórico, porque a rolagem é aplicada no elemento errado. | `src/components/lux/AIAgentView.tsx:128` | A |
| E088 | Prender a altura do quadro do Pipeline à janela com rolagem por coluna | O quadro cresce com a página: 1272 px com 30 negócios e 7105 px com 200 em 1366x768, e o nome da etapa, o "Adicionar negócio" e a barra de rolagem lateral somem da vista. | `src/components/lux/DealsView.tsx:127` | A |
| E089 | Refazer a janela de criar e editar campanha com rodapé fixo | "Nova Campanha" ocupa 750 dos 768 px de altura em 1366 px, mas mostra só cerca de um terço dos 1474 px do formulário numa janela de 512 px, com "Visibilidade" antes do nome e sem "Cancelar". | `src/components/lux/CampaignsView.tsx:363` | A |
| E090 | Alinhar o nome dos workflows e mostrar a última execução | O nome vem depois dos ícones das etapas, então cada etapa a mais o empurra 48 px: pelo código, em 1366 px ele começa em x=393, 441 ou 489 com 2, 3 ou 4 etapas; sem etapas (x=317) sobra um recuo vazio de 16 px ou, quando o texto quebra, uma linha em branco acima do nome. | `src/components/lux/workflows/WorkflowCard.tsx:114` | A |
| E091 | Enxugar a janela de novo workflow | A janela mostra as mesmas 4 etapas 3 vezes (trilha, fichas e chaves), corta a última ficha 80 px além da borda em 1366 px e esconde o botão de criar abaixo da dobra (termina em 866 px numa tela de 768). | `src/components/lux/WorkflowsView.tsx:248` | A |
| E098 | Distribuir as etapas do Pipeline pela largura disponível | As colunas têm largura fixa de 288 px: em 1920 px sobram cerca de 128 px vazios à direita, e os cartões ficam 9 px para dentro do cabeçalho da coluna (x=289 contra x=280). | `src/components/lux/deals/DealColumn.tsx:24` | M |
| E099 | Reorganizar o registro de atividade no detalhe do negócio | O registro de atividade põe seletor, texto e 3 botões empilhados na mesma linha: a coluna de botões tem 108 px contra 80 px do texto, e dois deles são só ícone, sem nome acessível. | `src/components/lux/deals/DealDetailDrawer.tsx:212` | M |
| E100 | Alinhar e formatar os números do cartão de campanha | Os 4 números da campanha ficam centralizados e espalhados por 1575 px em 1920 px, e saem sem separador de milhar ("2212336900 emails", "1234567/1234567"). | `src/components/lux/CampaignsView.tsx:601` | M |
| E104 | Trazer os critérios do IPC para o começo da tela | Os critérios, que são a tarefa da tela, só começam em y=430 em 1366 px e y=602 em 375 px, depois do resumo de peso médio e do bloco de recálculo. | `src/components/lux/ICPConfigView.tsx:278` | M |
| E109 | Mostrar as colunas em esqueleto enquanto o Pipeline carrega | No carregamento o Pipeline mostra só a frase "Carregando pipeline...", com 15% da área ocupada e 545 px em branco em 1366x768, enquanto o topo já afirma "0 negócios · Total". | `src/components/lux/DealsView.tsx:134` | A |
| E110 | Avisar que falta a etapa ao criar um negócio | Em 1366 px o campo "Estágio" do "Novo Negócio" abre em branco, sem texto de ajuda nem marca de obrigatório, e o botão fica ativo conferindo só 1 dos 2 campos exigidos. | `src/components/lux/deals/AddDealDialog.tsx:21` | A |
| E111 | Confirmar o disparo e girar só a campanha clicada | "Enviar agora" dispara e-mails reais com 1 clique, sem confirmação, e enquanto envia desabilita e gira o botão de todas as campanhas ativas da lista. | `src/components/lux/CampaignsView.tsx:566` | A |
| E112 | Pedir confirmação ao remover modelo de e-mail e passo | 3 botões de remover apagam com 1 clique e sem aviso: modelo da biblioteca, passo da campanha e passo do workflow. NÃO VERIFICADO VISUALMENTE | `src/components/lux/campaigns/EmailTemplatesTab.tsx:195` | A |
| E113 | Não mostrar zeros enquanto Workflows e Campanhas carregam ou falham | No erro e no carregamento em 1366 px as duas telas exibem 4 indicadores zerados e "0 ativos"; em Workflows o esqueleto ainda repete outra fileira de 4 quadros e um gráfico que a tela não tem. | `src/components/lux/WorkflowsView.tsx:244` | A |
| E114 | Confirmar a remoção e destacar uma ação no workflow aberto | Com o workflow aberto, "Remover" apaga com 1 clique e sem confirmação, e "Executar Agora" gira em todos os cartões ao mesmo tempo porque usa um único estado de envio. NÃO VERIFICADO VISUALMENTE | `src/components/lux/WorkflowsView.tsx:348` | A |
| E115 | Mostrar erro e estado vazio em Configurar IPC | Com falha de carregamento ou sem perfil, a tela é idêntica: "0 Peso médio", botão "Salvo" e 383 px em branco em 1366x768 (17% de ocupação), sem aviso nem ação. | `src/components/lux/ICPConfigView.tsx:33` | A |
| E116 | Confirmar antes de limpar a conversa do Agente IA | O botão "Limpar" apaga todo o histórico com 1 clique, sem confirmação, e aparece ativo mesmo sem nenhuma mensagem em 1366 px. | `src/components/lux/AIAgentView.tsx:185` | A |
| E117 | Mostrar erro e carregamento na conversa do Agente IA | Carregando, com erro e vazio, a tela é a mesma nos 3 estados em 1366 px: saudação e selo verde "Online", que é texto fixo. | `src/components/lux/AIAgentView.tsx:101` | A |
| E125 | Dar um próximo passo ao Pipeline sem nenhum negócio | Sem negócios, a tela repete "Sem negócios" 5 vezes em 11 px e deixa 587 px vazios embaixo em 1920x1080 (23% de ocupação). | `src/components/lux/deals/DealColumn.tsx:52` | M |
| E126 | Convidar a criar o primeiro workflow na lista vazia | Workflows vazio mostra só "Nenhum workflow criado", sem explicação nem botão, com 408 px em branco embaixo em 1366x768 (17% de ocupação), diferente de Campanhas, que tem os dois. | `src/components/lux/WorkflowsView.tsx:335` | M |
| E130 | Mostrar prioridade, valor e etiquetas completas no cartão do negócio | O cartão indica a prioridade só pela cor de uma bandeira de 14 px, corta as etiquetas em 3 sem avisar e corta o título em 2 linhas sem dica. | `src/components/lux/deals/DealCard.tsx:22` | M |
| E131 | Ligar rótulos aos campos de negócio, tarefa e motivo de perda | O detalhe do negócio tem 5 campos sem rótulo associado e o "Novo Negócio" tem 3 (medição semRotulo em 1366 px); os rótulos são soltos, em 10 px maiúsculo, com a abreviação "Fech. esperado". | `src/components/lux/deals/DealDetailDrawer.tsx:125` | M |
| E135 | Formatar o valor do negócio em reais nos campos de edição | O mesmo negócio aparece como "R$ 12.501" no cartão e "12500.5" no detalhe em 1366 px, porque o campo é numérico cru e o cartão arredonda os centavos. | `src/components/lux/deals/DealDetailDrawer.tsx:127` | A |
| E144 | Corrigir acentos nos textos de IPC, campanhas e mensagens | Há cerca de 25 linhas visíveis sem acento em 5 arquivos, como "As empresas ja qualificadas", "organizacao ativa", "Data de inicio" e "Ola {nome}"; em Configurar IPC aparecem já na abertura, em todas as larguras. | `src/components/lux/ICPConfigView.tsx:318` | M |
| BL | Traduzir e hierarquizar o rastreio da campanha | O painel de rastreio mostra 8 quadros iguais com 4 rótulos em inglês ("Open rate", "Click rate", "Reply rate", "Bounces") e a situação do destinatário crua do banco, só com a inicial maiúscula. NÃO VERIFICADO VISUALMENTE | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx:259` | M |
| BL | Aumentar e nomear os controles do editor avançado de workflow | Cada passo do editor tem 4 botões de 24 px colados a 4 px, com "▲/▼" de texto para abrir ao lado de setas quase iguais para mover, e 3 tipos de passo com campo sem rótulo. NÃO VERIFICADO VISUALMENTE | `src/components/automation/WorkflowEditor.tsx:535` | M |
| BL | Limpar e nomear os cartões de critério do IPC | Cada um dos 5 critérios repete o peso 2 vezes, traz um ícone de ajustes que não faz nada, e a tela soma 21 textos de 10 px, 2 botões e vários campos sem nome acessível em 1366 px. | `src/components/lux/ICPConfigView.tsx:407` | M |
| BL | Subir a barra de salvar do IPC acima do menu do celular | No celular o único jeito de salvar é a barra flutuante, presa a 24 px do fundo, a mesma faixa do menu inferior fixo (que começa em y=757 de 812 em 375 px). NÃO VERIFICADO VISUALMENTE | `src/components/lux/StickySaveBar.tsx:30` | M |
| BL | Ajustar altura, campo e datas da conversa do Agente IA | A caixa usa altura fixa `100vh - 240px`: sobram 87 px embaixo em 1366x768 e a página passa 9 px da tela em 375 px, onde a dica do campo é cortada em "Pergunte sobre suas en"; as mensagens só trazem a hora. | `src/components/lux/AIAgentView.tsx:35` | M |
| BL | Permitir abrir e mover negócios pelo teclado | Os 30 cartões recebem foco e se anunciam como botão, mas só respondem ao mouse: o quadro registra apenas o sensor de ponteiro e o cartão só tem onClick. NÃO VERIFICADO VISUALMENTE | `src/components/lux/deals/DealCard.tsx:56` | M |

### Dashboard, menu e páginas públicas

| Tela | Nota | O que salta primeiro | Avaliação |
|---|---|---|---|
| Dashboard | 4,5 | A saudação com o nome em dourado e os 4 atalhos; o primeiro indicador só aparece em y=327 em 1366 | Vista cheia, extrema, vazia, com 1 item, com erro e carregando, no escuro e no claro. A estrutura é boa, mas concentra a maior parte dos defeitos do grupo: corte de valor, linha escondida e erro que vira carregamento eterno. O tema claro tem os mesmos defeitos, sem outros próprios. |
| Casca do sistema (menu, cabeçalho, barra inferior, busca, atalhos, novidades, notificações, tema, conta) | 6 | O item ativo em dourado, que cumpre bem o papel; em seguida os contadores amarelos do sino e das novidades | Boa base: item ativo claro, busca rápida e nomes na dica do menu recolhido. Na captura do menu recolhido com a página rolada os ícones não aparecem, mas com a página no topo aparecem; tratei como efeito da captura, sem confirmar. O tour de boas-vindas foi avaliado só pelo código. |
| Entrada | 7 | O botão amarelo Entrar, como deve ser | Tela boa, com uma ação principal clara nos dois temas. Faltam alinhar o botão de demonstração, traduzir a assinatura e reduzir o número de animações de fundo. |
| Autorização de aplicativo | 7 | NÃO VERIFICADO na imagem: a captura mostra a tela de entrada, porque exige sessão | Avaliada só pelo código: título, lista do que será acessado e os botões Negar e Aprovar estão claros, com carregamento e erro tratados. Nenhum defeito visual pôde ser confirmado em imagem. |
| Redefinir senha | 8 | O cadeado vermelho e o título Link inválido | Boa. Só o estado de link inválido foi visto em imagem; o formulário e a confirmação foram lidos no código. Diz o que houve e dá a saída. |
| Convite | 6,5 | NÃO VERIFICADO na imagem: a captura mostra a tela de entrada, porque exige sessão | Avaliada só pelo código. A mensagem de erro explica bem o caso de e-mail diferente, mas o convite não diz o nome do workspace (dado que a tela não busca hoje, por isso foi para propostas). |
| Pesquisa de satisfação | 6 | O botão Enviar apagado e a fileira de notas; a pergunta, que é o mais importante, está em cinza | Curta e clara no computador; no celular, onde o cliente mais responde, as notas são pequenas demais. O botão enviar fica corretamente desativado até escolher a nota. |
| Status da plataforma | 6 | A palavra Operacional em verde, e logo depois a faixa de disponibilidade | Responde à pergunta na primeira linha. Perde pontos por textos sem acento e pela data em formato técnico. Em produção apareceu "Sem dados". |
| Central de Ajuda | 6,5 | O filtro Todos em amarelo e a busca | Estrutura muito boa, com busca, filtros e estado sem resultado. O problema é o texto quase todo sem acento, inclusive nos filtros. |
| Política de privacidade | 8 | O cartão do encarregado com o e-mail em destaque | Tela boa, a melhor do grupo em texto. As linhas em 1920 passam um pouco da largura ideal de leitura, sem prejuízo que justifique etapa própria. |
| Painel incorporado | 6,5 | O aviso de link incompleto, único conteúdo da captura | Só o estado sem token foi visto; cartões e barras foram lidos no código e têm carregamento e vazio tratados. O defeito confirmado é a falta de acentos nos avisos. |
| Página não encontrada | 8 | O número 404 em 60px | Boa nos dois temas: explica e dá duas saídas. O espaço entre ícone e texto dos botões é um pouco maior que o normal, detalhe que não justifica etapa. |
| Falhas (ErrorBoundary e FalhaDaTela) | 6 | NÃO VERIFICADO em imagem | Avaliadas só pelo código. A falha de uma tela mantém o menu, o que é ótimo, mas não oferece nova tentativa; a falha geral mostra detalhe técnico em inglês. |

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E015 | Separar a lixeira do botão de fechar no painel de notificações | No painel de notificações, em 1366 e em 375, o X de fechar fica por cima do botão de apagar todas: os centros estão a cerca de 6px um do outro (X em 1342,24 e lixeira em 1336,30). | `src/components/lux/NotificationsPanel.tsx:200` | A |
| E016 | Mostrar a primeira linha da tabela de empresas do Dashboard | Na tabela Empresas Identificadas, o cabeçalho de 41px fica por cima da primeira linha, que começa em top 0; com 1 empresa cadastrada a única linha fica parcialmente escondida. | `src/components/lux/CompanyTable.tsx:115` | A |
| E017 | Mostrar o nome do provedor no editor de preços do Dashboard | No cartão Custo de enriquecimento em 1366, o nome do provedor fica com largura 0 no editor de preços e sobram só campos com número, sem dizer de qual provedor é cada um; em 1920 o nome tem só 92px e corta o complemento ("LeadContact…"). | `src/components/lux/EnrichmentCostPanel.tsx:166` | A |
| E022 | Fazer o valor caber nos cartões de indicador do Dashboard | No Dashboard em 1366, "R$ 384.501" em 30px monoespaçado termina em x=689 num cartão que acaba em 695 (invade o respiro de 20px), valores maiores saem cortados e o minigráfico de 80px passa da borda em Integrações. | `src/components/lux/StatsGrid.tsx:211` | A |
| E031 | Alinhar o cabeçalho às colunas na tabela de empresas do Dashboard | Em 1920 o título "Setor" começa em x=525 e o dado do setor em x=643, uma diferença de 118px, porque o cabeçalho usa largura automática e as linhas usam flex com larguras fixas. | `src/components/lux/CompanyTable.tsx:119` | M |
| E032 | Alinhar à esquerda os itens longos do menu lateral | Em 375, 1366 e 1920, "Fornecedores e Transportadoras" e "Sinais de Intenção" (quando tem contador) quebram em 2 linhas centralizadas e ocupam 58px, contra 38px dos demais itens. | `src/components/lux/layout/Sidebar.tsx:328` | M |
| E033 | Corrigir os números cortados e a falta de legenda no gráfico do Dashboard | No gráfico Performance Semanal em 1366 e 1920, o eixo mostra ".25" e ").75" cortados na esquerda, usa frações de empresa e não há legenda para as 2 linhas. | `src/components/lux/dashboard/PerformanceChart.tsx:77` | M |
| E034 | Tornar legível o percentual do anel nas Automações do Dashboard | No cartão Automações, a taxa aparece dentro de um anel de 28px em letra de 8px e sem o sinal de %, difícil de ler e sem dizer o que o número significa. | `src/components/lux/AutomationsList.tsx:138` | M |
| E035 | Dar contraste ao selo Melhoria e ao ícone de enriquecimento | No tema escuro, o selo "Melhoria" em Novidades e o ícone de enriquecimento em Notificações usam `text-accent-foreground` sobre fundo escuro e ficam quase invisíveis (2 pontos). | `src/components/lux/ChangelogDialog.tsx:20` | M |
| E101 | Aumentar as notas da pesquisa de satisfação no celular | Na pesquisa em 375, as 11 notas ficam em uma linha só, com 21px de largura cada e 6px entre elas, e o "10" encosta nas bordas. | `src/pages/SurveyResponse.tsx:112` | A |
| E118 | Mostrar erro com nova tentativa nos indicadores do Dashboard | Quando a consulta falha, os indicadores do Dashboard ficam em carregamento para sempre, e o carregamento mostra 4 blocos numa grade de 5, deixando um buraco de cerca de 215px em 1366. | `src/components/lux/StatsGrid.tsx:288` | A |
| E124 | Diferenciar falha de lista vazia nos blocos do Dashboard e em Notificações | Automações, Empresas, Atividades e Notificações (4 blocos) não tratam erro: quando a busca falha, mostram a mesma mensagem de quando não há nada. | `src/components/lux/AutomationsList.tsx:65` | A |
| E138 | Manter o nome da empresa na tabela do Dashboard no celular | Em 375 a tabela Empresas Identificadas mostra setor, local e score, mas a coluna do nome fica sem largura e some; em 1366 o CNPJ de 108px é cortado em 52px. | `src/components/lux/CompanyTable.tsx:112` | A |
| E139 | Corrigir acentos e datas nas páginas públicas e nos avisos de status | A Central de Ajuda tem pelo menos 81 palavras sem acento ("Prospeccao", "nao"), a página de Status tem 7 linhas assim e mostra a data como "2026-12-23T12:44:39.136Z" em 10px. | `src/lib/helpContent.ts:41` | A |
| BL | Igualar a altura e enxugar o texto dos cartões de indicador | Em 1366 os 5 cartões da mesma fileira têm alturas de 176, 172, 190, 152 e 212px, e "3 chaves · 4 hooks" quebra em 4 linhas porque disputa espaço com um selo que repete a informação. | `src/components/lux/StatsGrid.tsx:195` | M |
| BL | Tirar o vazio e o corte de texto dos atalhos do Dashboard | Os 4 atalhos têm 142px de altura com cerca de 45px vazios embaixo, reservados para um "Acessar" invisível, e em 375 as 4 descrições aparecem cortadas ("Defina seu perfil de…"). | `src/components/lux/QuickActions.tsx:60` | M |
| BL | Equilibrar as colunas de Automações e de custo no Dashboard | Abaixo do cartão Automações sobra uma área vazia de cerca de 630px em 1366 com 1 automação e 1 provedor, porque a coluna de funil e custo é bem mais alta e a lista de provedores e preços cresce sem limite. | `src/components/lux/DashboardView.tsx:180` | M |
| BL | Ajustar a altura da tabela de empresas do Dashboard ao conteúdo | O cartão Empresas Identificadas tem 500px fixos com linhas de 72px: com 30 empresas cabem cerca de 5, e com 1 empresa sobram cerca de 355px vazios. | `src/components/lux/CompanyTable.tsx:65` | M |
| BL | Manter o valor ao lado do provedor no cartão de custo | No cartão Custo de enriquecimento em 1366 e 375, o valor em dólar cai para a linha de baixo e fica alinhado à esquerda, enquanto em 1920 fica à direita. | `src/components/lux/EnrichmentCostPanel.tsx:123` | M |
| BL | Zerar a barra do funil quando não há empresas | No Funil de Enriquecimento, a etapa Raspadas usa 100% fixo, então aparece uma barra cheia ao lado do número 0. | `src/components/lux/EnrichmentFunnel.tsx:88` | M |
| BL | Fazer o período do Dashboard parecer informação e não botão | No topo do Dashboard, "Últimos 7 dias" tem borda, ícone e a mesma altura do botão Editar Layout, mas é um texto parado que não responde ao clique. | `src/components/lux/DashboardView.tsx:260` | M |
| BL | Alinhar o botão de demonstração e o rodapé da tela de entrada | No login em 1366 e 1920, o botão "Explorar em modo demonstração" tem 448px sob um cartão de 380px (34px a mais de cada lado); em 1366x768 a página mede 825px, o botão fica cortado na dobra e o rodapé aparece atrás dele. | `src/pages/Login.tsx:52` | M |
| BL | Manter o fechar visível e o botão no tamanho certo em Novidades | Em Novidades a janela inteira rola (até 80vh), levando o título e o X embora, e "Marcar tudo como visto" estica para 622px de largura. | `src/components/lux/ChangelogDialog.tsx:42` | M |
| BL | Oferecer nova tentativa quando uma tela não carrega | O aviso "Esta tela não carregou" tem 1 só saída, ir para o Dashboard, e a página geral de erro mostra o bloco técnico "Stack Trace" em inglês para qualquer usuário. NÃO VERIFICADO VISUALMENTE | `src/components/lux/FalhaDaTela.tsx:28` | M |
| BL | Permitir abrir itens de Automações, Atividades e Notificações pelo teclado | As linhas clicáveis de 3 listas (Automações, Atividades e Notificações) são blocos comuns com clique, que não recebem foco pela tecla Tab. NÃO VERIFICADO VISUALMENTE | `src/components/lux/AutomationsList.tsx:147` | M |
| BL | Deixar visível e nomeado o botão de dispensar notificação | O X que dispensa uma notificação só aparece ao passar o mouse, mede 14px e não tem nome para leitor de tela. | `src/components/lux/NotificationsPanel.tsx:326` | M |
| BL | Aumentar e nomear os controles do cabeçalho e da barra inferior | No celular o botão que abre o menu mede 20x20px, o botão da conta não tem nome acessível e as abas da barra inferior removem o contorno de foco (2 lugares). | `src/components/lux/layout/Header.tsx:98` | M |
| BL | Usar um só nome para cada tela nos atalhos, no menu e nos selos | A mesma tela muda de nome conforme o lugar ("Dashboard" e "Home", "Agente IA", "IA" e "Abrir IA"), e 3 selos mostram códigos internos como "task_due", "google_maps" e "sdr". | `src/components/lux/QuickActions.tsx:27` | M |

### Google Maps, Oráculo, Automações e afins

| Tela | Nota | O que salta primeiro | Avaliação |
|---|---|---|---|
| Google Maps | 6 | Botão amarelo Nova Raspagem, seguido do aviso Offline (DB) | Hierarquia clara e diálogo bem dimensionado. Perde por excluir sem confirmar, por zeros em caso de erro e por termos em inglês. A lista de raspagens nunca apareceu preenchida nas capturas, então a linha foi avaliada só pelo código. |
| Oráculo | 4 | Faixa vermelha Cookie Lusha com erro e, depois, o botão amarelo solto no meio do cartão | É a tela mais problemática do grupo: dois formulários parecidos, resultado muito abaixo e quebra visível em 375 e 1366. O tema claro repete os mesmos defeitos. |
| Fornecedores e Transportadoras | 5 | Os cartões de última sincronização, antes da lista procurada | Boa ideia de mostrar a saúde da sincronização, e o estado de erro tem nova tentativa. Na simulação há 30 origens, o que empurra a lista para y de cerca de 1671; o número real de origens não foi verificado, por isso não virou achado. |
| Automações (Tempo Real) | 5 | Título de 30 px em degradê, antes dos números | Tabela legível e erro bem tratado, com Tentar novamente. Perde por mostrar zeros durante a carga e por diferenciar etapas só pela cor. |
| Lista de Supressão | 6 | Botão amarelo Suprimir | É a tela mais simples e direta do grupo, e a confirmação de remoção cita o e-mail. Precisa de ajustes no celular e do alinhamento com o título. |
| Enriquecimento por CNPJ | 5 | Títulos de cartão do mesmo tamanho do título da página (24 px) | Os motivos de falha estão em linguagem simples, um ponto forte. O estado de erro é o pior do grupo: texto em inglês, sem botão e com carga infinita. |

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E020 | Conter o filtro de datas do histórico do Oráculo dentro do cartão em 1366 | No Oráculo em 1366 px o segundo campo de data termina em 1389 px, 24 px além da tela, e cria rolagem horizontal na página inteira. | `src/components/lux/LushaIntelligenceView.tsx:1700` | A |
| E021 | Impedir que os cartões de sincronização estourem a largura no celular | Em Fornecedores e Transportadoras a página fica 59 px mais larga que a tela em 375 px e 1001 px mais larga quando a mensagem de erro é longa. | `src/components/lux/EspelhoView.tsx:191` | A |
| E030 | Quebrar a barra de ações do histórico do Oráculo em telas de 375 | Em 375 px a página do Oráculo fica 343 px mais larga que a tela (360 px com textos longos), em grande parte porque o cabeçalho do histórico tem até 5 controles numa linha que não quebra. | `src/components/lux/LushaIntelligenceView.tsx:1637` | A |
| E102 | Reorganizar a linha da Lista de Supressão no celular | Em 375 px o e-mail mostra 124 de 220 px mesmo com dado comum, e com texto longo a linha chega a cerca de 250 px porque a observação não tem limite de linhas. | `src/components/lux/EmailSuppressionsView.tsx:126` | A |
| E119 | Pedir confirmação antes de excluir raspagem e limpar histórico | Três ações agem no primeiro clique, sem confirmação: Deletar e Cancelar na raspagem e Limpar no Oráculo, que apaga o histórico inteiro do usuário, enquanto excluir 1 item desse mesmo histórico pede confirmação. NÃO VERIFICADO VISUALMENTE | `src/components/lux/GmapsScraperView.tsx:461` | A |
| E120 | Mostrar esqueleto em vez de zeros enquanto Automações carrega | Durante a carga em 1366 px os 7 indicadores mostram 0 e a aba exibe Nenhuma empresa encontrada, porque o estado de carga só é usado no botão Atualizar. | `src/components/lux/automations/AutomationsRealtimeView.tsx:38` | A |
| E121 | Oferecer nova tentativa e texto claro nos erros de CNPJ e do histórico do Oráculo | No erro, a tela de CNPJ mostra a frase técnica em inglês Edge Function returned a non-2xx status code sem botão e mantém 4 blocos de carga para sempre; o histórico do Oráculo também não tem botão. | `src/pages/CnpjSettingsPage.tsx:79` | A |
| E127 | Diferenciar os estados por ícone em Automações e na sincronização | Os 3 estágios de cada empresa usam o mesmo ícone para feito e pendente, com um anel de carga até em etapa concluída, e na sincronização parcial e falha têm o mesmo ícone cinza. | `src/components/lux/automations/AutomationStageBadge.tsx:11` | A |
| E136 | Traduzir estados e origens que aparecem crus no Oráculo e em Automações | A aba Histórico do Oráculo mostra running e completed, que faltam no mapa de 13 estados, e a fila de Automações mostra google_maps, lusha e linkedin em todas as linhas. | `src/components/lux/lusha/StatusBadge.tsx:21` | A |
| E137 | Deixar claro o que é gratuito e o que gasta crédito no Oráculo | O subtítulo promete Busca gratuita, mas a mesma tela tem a aba Resultados (Lusha pago), o painel Consumo diz que consome créditos pagos e há 2 botões com o mesmo nome Buscar Decisores. | `src/components/lux/LushaIntelligenceView.tsx:1273` | A |
| BL | Colocar o botão Buscar Decisores no fim do formulário por domínio | Em 1366 px o botão termina em 805 px, no meio de um cartão que vai até 1341 px, porque a linha de ação ocupa só uma das 2 colunas; os dois blocos acima têm 162 e 130 px de altura. | `src/components/lux/LushaIntelligenceView.tsx:1312` | M |
| BL | Fechar o buraco na grade de departamentos do Oráculo | Em 1366 px os 5 grupos de departamentos numa grade de 3 colunas deixam uma célula vazia de cerca de 326 por 196 px, e o primeiro resultado só aparece em y=1904. | `src/components/lux/LushaIntelligenceView.tsx:1967` | M |
| BL | Trocar as falsas abas de Fornecedores pelo componente de abas | Em 1366 px a quarta opção, Colaboradores, cai sozinha numa segunda linha; as opções são 4 botões de 36 px ao lado de uma busca de 40 px e a ativa usa o amarelo de ação principal. | `src/components/lux/EspelhoView.tsx:220` | M |
| BL | Trocar a classe glass-card sem estilo por um cartão de verdade | A classe glass-card não existe em nenhum CSS do projeto; em Supressão e Espelho o bloco fica sem borda nem fundo e o conteúdo começa em 300 px enquanto o título começa em 280 px. | `src/components/lux/EmailSuppressionsView.tsx:66` | M |
| BL | Compactar a lista de falhas do Enriquecimento por CNPJ | Cada uma das 20 falhas ocupa cerca de 124 px, o que leva a página a 3883 px em 1366 e deixa o bloco Uso e fila em y=3665. | `src/pages/CnpjSettingsPage.tsx:173` | M |
| BL | Ajustar os dois cartões da API do Google na tela de raspagem | Em 1366 px o cartão de ativação tem cerca de 45 px vazios embaixo para igualar o vizinho; em 375 px sua descrição mostra 217 de 403 px, e os botões de informação têm 12 por 12 px. | `src/components/lux/PlacesApiNewToggle.tsx:80` | M |
| BL | Igualar a altura dos controles lado a lado na raspagem e no teto de créditos | Atualizar tem 36 px ao lado de Nova Raspagem com 40 px, e o botão Salvar teto tem 36 px ao lado de um campo de 40 px. | `src/components/lux/GmapsScraperView.tsx:182` | B |
| BL | Não exibir zeros nos indicadores da raspagem quando a leitura falha | No cenário de erro em 1366 px, 3 dos 4 indicadores mostram 0 ao lado de um cartão que diz Erro. | `src/components/lux/GmapsScraperView.tsx:275` | M |
| BL | Dar uma ação aos estados vazios da raspagem e da supressão | Os 2 estados vazios não oferecem botão: o da raspagem diz "Crie uma nova raspagem para começar" e é montado à mão, fora do componente EmptyState; o da supressão só informa que ainda não há e-mails na lista. | `src/components/lux/GmapsScraperView.tsx:487` | M |
| BL | Trocar os giradores por esqueleto nas listas do grupo | Em 1366 px a Supressão carregando mostra só um girador de 20 px numa área vazia de mais de 500 px, e outras 4 listas do grupo usam o mesmo recurso. | `src/components/lux/EmailSuppressionsView.tsx:96` | M |
| BL | Nomear campos, interruptores e botões sem rótulo | No diálogo de nova raspagem 5 rótulos não estão ligados aos campos e 4 interruptores não têm nome; na Supressão 2 campos só têm texto de exemplo e o botão vira apenas um + em 375 px. | `src/components/lux/GmapsScraperView.tsx:199` | M |
| BL | Permitir ler por inteiro nomes e erros cortados | Em 1366 px o nome longo da empresa em Automações mostra 276 de 599 px e a mensagem de falha da sincronização 405 de 1214 px, os dois sem dica ao passar o mouse. | `src/components/lux/automations/CompanyAutomationTable.tsx:60` | M |
| BL | Trocar jargão técnico por português nas telas de captura | Pelo menos 10 textos de 7 arquivos usam termos internos como Scraper, Jobs, Enrichment, Erros (DLQ), Offline (DB), Cookie Lusha, server-side, edge functions, (A-114) e hits válidos. | `src/components/lux/GmapsScraperView.tsx:175` | M |
| BL | Dar largura útil ao campo de LinkedIn da empresa no celular | Em 375 px o campo da página do LinkedIn fica com cerca de 57 px e mostra só a letra E do exemplo, espremido por dois botões que não encolhem. | `src/components/lux/LushaIntelligenceView.tsx:1383` | M |
| BL | Unificar datas, valores, plurais e acentos nas telas de captura | O grupo mistura 23 de dez. de 2026, 09:30 com 23/12/2026, 09:44:39, mostra US$ 0.00 e 0.0% com ponto, tem plurais com (s) em 21 linhas de 6 arquivos, 3 textos sem acento e 4 emojis no lugar de ícones. | `src/components/lux/EspelhoView.tsx:50` | M |
| BL | Travar o tamanho da caixa de ícone do cabeçalho nas três telas | Em 375 px a caixa de ícone ao lado do título encolhe de 44 px para cerca de 20 px no Espelho e 23 px na Supressão, e de 40 px para cerca de 31 px no Oráculo, virando uma pílula fina. | `src/components/lux/EspelhoView.tsx:130` | M |
| BL | Manter selo e botão de remover inteiros na Lista de Supressão | O botão de remover encolhe de 32 para 22 px de largura em 7 de 31 linhas em 375 px e em 50 de 201 linhas com texto longo, também em 1366, e o selo Reclamação (spam) quebra em 2 linhas. | `src/components/lux/EmailSuppressionsView.tsx:137` | M |
| BL | Compactar os indicadores de Automações para mostrar mais empresas | Em 1366 px a primeira empresa só aparece em y=498 e cabem 5 de 30 linhas; os 7 cartões têm 106 px de altura com o rodapé vazio em 4 deles, e em 375 px o sétimo fica sozinho na linha. | `src/components/lux/automations/AutomationKpiCards.tsx:32` | A |

### Analytics, Configurações e administração

| Tela | Nota | O que salta primeiro | Avaliação |
|---|---|---|---|
| Analytics | 5 | Os 4 indicadores do topo | Muita informação útil e bom estado de erro geral, mas o NaN no funil e a escala invertida das coortes fazem o gestor ler errado. |
| Configurações | 4 | Título Informações da Conta e foto | O começo da aba Conta é limpo e bem alinhado; depois vira uma fila de painéis técnicos sem relação com a conta da pessoa. |
| API & Webhooks | 6 | Botão Nova chave | Chaves e webhooks são claros e já confirmam exclusão citando o nome; contas de e-mail e o estado de erro puxam a nota para baixo. |
| Workspaces | 6 | Botão Novo workspace e os cartões de workspace | Boa separação em blocos e diálogo de remoção claro; o celular impede as duas tarefas principais. |
| Lixeira | 5 | Lista de itens com Restaurar | Lista simples, prazo visível e confirmação com o nome do item; a barra de abas estoura em todas as larguras. |
| Violações de Organização | 5 | Título vermelho e o formulário de alertas | Filtros completos e bom vazio; a configuração de alertas e 20 alertas ficam na frente do registro. |
| RLS Discovery | 7 | Selo vermelho com o total faltando | Tela técnica bem resolvida no computador: contagem, busca, filtro e lista na primeira tela. |
| Status do Sistema | 5 | Os 4 indicadores grandes | Boa síntese em 4 números, mas a cor não acompanha o valor e a falha aparece como ausência de dados. O selo geral em branco nas capturas vem do dado simulado e não foi apontado. |
| Plataforma (Admin) | 7 | Título Papéis da plataforma | Estados de vazio e erro corretos e revogação confirmada; faltam o alinhamento do rótulo Papel e a hierarquia de títulos. |
| Empresas (Admin) | 7 | A tabela de empresas | A melhor densidade do grupo, com linha de 39 px e dado logo no topo; o que falta é português e erro com saída. |

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E024 | Corrigir o "NaN" impresso no gráfico Funil de Conversão do Analytics | No Analytics a 1366 px, os rótulos à direita do funil mostram "NaN" no lugar do valor; no tema claro o mesmo texto é quase branco sobre fundo branco. | `src/components/lux/analytics/ConversionTab.tsx:101` | A |
| E025 | Inverter a escala de cor do quadro Coortes de entrada | No Analytics, a célula de 0 a 19% recebe a cor mais forte (bg-primary/70), a de 80 a 99% uma das mais fracas (bg-primary/10) e a de 100% a mais apagada de todas (bg-secondary/40); 0% e 17% ficam idênticos. | `src/components/lux/analytics/CohortCard.tsx:6` | A |
| E026 | Fazer a barra de 12 abas da Lixeira caber na largura da página | As 12 abas da Lixeira alargam a página em 927 px a 375, 347 px a 1366 e ainda 70 px a 1920, porque a barra não rola dentro do contêiner de 768 px. | `src/components/lux/RecycleBinView.tsx:136` | A |
| E027 | Conter o menu de abas de Configurações no celular | A 375 px as 5 abas de Configurações saem do cartão e alargam a página em 234 px; ao abrir Segurança, o conteúdo da tela fica cortado à esquerda. | `src/components/lux/SettingsView.tsx:201` | A |
| E028 | Mostrar o nome do membro no celular na tela Workspaces | A 375 px o seletor de papel de 110 px e os 4 botões de ícone cobrem o nome: em 4 de 5 membros só se lê a data de entrada, e a linha passa de 69 para cerca de 98 px. | `src/components/lux/organizations/MemberRow.tsx:69` | A |
| E029 | Exibir os botões de convite no celular na tela Workspaces | A 375 px a faixa Convites por link mostra só o papel e o e-mail (120 + 190 px); Enviar por e-mail, Gerar link e CSV ficam cortados pelo overflow-hidden do cartão, sem rolagem. | `src/components/lux/organizations/InviteSection.tsx:88` | A |
| E036 | Reorganizar a linha de conta de e-mail em API & Webhooks | A 1366 px o e-mail da conta cabe em 57 a 134 dos 192 px necessários; a 375 px ele some, o erro quebra em uma palavra por linha e os botões saem do cartão. | `src/components/lux/integrations/EmailAccountsPanel.tsx:377` | A |
| BL | Conter os botões de exportação do RLS Discovery no celular | A 375 px a página ganha 64 px de rolagem lateral: o grupo de 3 botões não quebra linha, corta "Copiar snippet" e empurra o selo de situação para fora da lista. | `src/components/lux/settings/RLSDiscoveryView.tsx:356` | B |
| BL | Dar largura ao texto dos itens da Lixeira no celular | A 375 px Restaurar e Excluir deixam cerca de 60 px para o texto: o nome vira "TechN..." e a data ocupa 6 linhas, com cartões de 135 px contra 62 px no computador. | `src/components/lux/RecycleBinView.tsx:94` | M |
| BL | Pôr os 4 indicadores do Analytics em duas colunas no celular | A 375 px os 4 cartões empilham em uma coluna e a primeira linha de dados só aparece em y=835, abaixo da tela de 812 px. | `src/components/lux/AnalyticsView.tsx:113` | M |
| BL | Fechar o buraco da grade na aba Dados & Enriquecimento | A 1366 px o cartão Crescimento ocupa 2 colunas logo após o 3º cartão e deixa meia linha vazia ao lado de Distribuição por Setor; Taxa de Enriquecimento sobra sozinha na última linha. | `src/components/lux/analytics/DataEnrichmentTab.tsx:25` | M |
| BL | Pedir confirmação e trocar a janela do navegador em Metas, NPS e Relatórios agendados | No Analytics, 3 botões de excluir apagam no primeiro clique e 2 edições abrem o window.prompt do navegador. NÃO VERIFICADO VISUALMENTE | `src/components/lux/analytics/GoalsTab.tsx:96` | A |
| BL | Pedir confirmação ao excluir time, suspender membro, rotacionar token e restaurar permissões | Em Workspaces e em Configurações > Segurança, 4 ações de efeito imediato rodam no primeiro clique, enquanto Remover membro já confirma. NÃO VERIFICADO VISUALMENTE | `src/components/lux/organizations/TeamsSection.tsx:298` | A |
| BL | Distinguir falha de lista vazia nas abas Metas, NPS e Ranking | As 3 abas do Analytics leem só data e isLoading: se a consulta falha, Metas mostra "Nenhuma meta" e NPS "Nenhuma pesquisa criada", enquanto Relatórios e Atribuição já usam DataError. NÃO VERIFICADO VISUALMENTE | `src/components/lux/analytics/GoalsTab.tsx:124` | A |
| BL | Mostrar erro e carregamento nas listas de chaves, webhooks e contas de e-mail | No modo erro a 1366 px, API & Webhooks mostra "Nenhuma chave criada ainda", igual ao vazio; as 3 listas ignoram o erro e chaves e webhooks também não têm carregamento. | `src/components/lux/integrations/ApiKeysPanel.tsx:21` | A |
| BL | Avisar falha de leitura na Lixeira e nos Alertas de violação | No modo erro a 1366 px a Lixeira diz "Nenhum item na lixeira." e Violações diz "Nenhum alerta disparado ainda", as mesmas frases do estado vazio. | `src/components/lux/RecycleBinView.tsx:43` | A |
| BL | Separar "falhou" de "sem dados" no Status do Sistema | No modo erro a 1366 px os 4 indicadores mostram "Sem dados" e "Nenhuma requisição registrada em 24 h"; só a trilha de auditoria informa a falha. Carregando, Disponibilidade também já afirma "Sem dados". | `src/components/lux/monitoring/MonitoringView.tsx:73` | A |
| BL | Ligar a cor dos indicadores do Status do Sistema ao valor medido | A 1366 px Disponibilidade marca 43,24% com meta de 99,9% e mantém o escudo verde fixo; Taxa de Erro é sempre vermelha, mesmo sem dados. | `src/components/lux/monitoring/MonitoringView.tsx:155` | M |
| BL | Mostrar o nome "Fila morta (DLQ)" inteiro no Status do Sistema | A 1366 px o nome da primeira fonte aparece como "F...", com 13 dos 92 px necessários e sem title; no vazio, Banco de dados vira "B...". | `src/components/lux/monitoring/MonitoringView.tsx:292` | M |
| BL | Eliminar o vão abaixo do gráfico de latência no Status do Sistema | A 1366 px o gráfico tem altura fixa de 300 px, mas o cartão estica até 643 px para acompanhar os 8 registros ao lado, sobrando cerca de 270 px vazios. | `src/components/lux/monitoring/MonitoringView.tsx:196` | M |
| BL | Compactar a lista de convites da tela Workspaces | A 1366 px cada convite ocupa cerca de 107 px em 4 linhas; com 30 convites são 3.200 px, e a tela chega a 6.303 px (28.604 px com 200). | `src/components/lux/organizations/InviteSection.tsx:163` | A |
| BL | Mostrar só os 5 alertas mais recentes em Violações de Organização | A 1366 px a tabela Alertas recentes lista até 20 linhas de 62 px (1.240 px) antes dos filtros e do registro de violações, que é o objetivo da tela. | `src/components/lux/OrgViolationsView.tsx:186` | M |
| BL | Alinhar a tabela Próxima melhor ação e reduzir a altura das linhas | Em Configurações a 1366 px a tabela tem 7 títulos para 8 células, e cada linha mede de 121 a 141 px porque negócio, contato e motivo quebram em até 6 linhas. | `src/components/lux/settings/NextBestActionPanel.tsx:134` | M |
| BL | Trocar o selo fixo "Conectado" e os emojis em Configurações > Integrações | As 3 integrações do topo mostram o selo verde "Conectado" escrito direto no código, sem consulta de estado, com emoji no lugar de ícone. | `src/components/lux/SettingsView.tsx:51` | M |
| BL | Trocar a chave pública truncada por um botão Copiar em API & Chaves | A chave anon aparece com 30 caracteres mais "••••••" e com select-all: quem copia leva uma chave inválida; nem ela nem a URL têm botão de copiar. | `src/components/lux/SettingsView.tsx:474` | M |
| BL | Mostrar o erro de senha no campo e bloquear Salvar em Configurações | Senha com menos de 8 caracteres ou diferente da confirmação só é recusada em aviso flutuante após Salvar, e o nome já foi gravado antes dessa checagem. NÃO VERIFICADO VISUALMENTE | `src/components/lux/SettingsView.tsx:138` | M |
| BL | Dar nome acessível às chaves e aos botões de ícone de Configurações | Na aba Notificações 6 chaves liga/desliga não têm nome; faltam também nas de IP e push e no botão de baixar de cada pedido de titular; olho e copiar medem 12×12 px. | `src/components/lux/SettingsView.tsx:383` | M |
| BL | Acentuar os textos sem acento de Analytics, Configurações, Integrações e Workspaces | A busca encontra 61 linhas com palavras sem acento nas pastas de gestão, como "Mascaramento de dados sensiveis", "Acao", "Nao configurado", "Ultimo toque" e "Visao geral". | `src/components/lux/settings/PiiMaskingPanel.tsx:56` | M |
| BL | Traduzir a tela administrativa de empresas e dar saída ao erro | A 1366 px a tela mostra "Companies: Visão Admin", "Enriched", "Org" e "Nenhuma company encontrada"; no erro exibe "Edge Function returned a non-2xx status code", com reticências no contador e sem botão na caixa. | `src/pages/AdminCompanies.tsx:107` | M |
| BL | Pôr o rótulo Papel acima do campo em Administração da plataforma | A 1366 px o rótulo "Papel" fica à esquerda do seletor, encostado a 0 px, enquanto "ID do usuário" fica acima do campo; os títulos dos cartões (24 px) são maiores que o título da página (20 px). | `src/components/lux/admin/PapeisGlobaisCard.tsx:120` | B |
| BL | Remover a margem dobrada da Lixeira e de Violações de Organização | As duas telas somam p-6 próprio aos 24 px da página: a 1366 px o conteúdo de Violações fica a 48 px da borda, contra 24 px em Workspaces e Integrações, e o título começa 24 px mais baixo. | `src/components/lux/RecycleBinView.tsx:136` | B |
| BL | Impedir que o painel de Configurações passe da borda direita com texto longo | Na aba Segurança (extremo, 1366 px) o painel estica até x=1615 e cria 249 px de rolagem lateral; na aba Conta sobram 4 px. | `src/components/lux/SettingsView.tsx:218` | M |

### Monitoramento Técnico (30 abas)

| Tela | Nota | O que salta primeiro | Avaliação |
|---|---|---|---|
| Monitoramento: Status Automações | 4 | Os 4 cartões de números | Boa escolha de primeira aba, mas mostra 0 quando falha e esconde a maior parte das execuções. |
| Monitoramento: Execuções | 6 | Os selos de estado dos cartões | É a aba mais completa, com vazio e erro tratados. Falta alinhar cartões e tirar a paginação da grade. |
| Monitoramento: Trilha de Auditoria | 6 | A grade de filtros | Filtros bem rotulados e erro com nova tentativa. Identificadores com 40% de opacidade são quase ilegíveis. |
| Monitoramento: Erros do Cliente | 6 | Os selos vermelhos de contagem | Lista simples, com vazio e erro corretos. Peca nos acentos e no seletor cortado. |
| Monitoramento: Saúde do Banco | 6 | As faixas verdes e vermelhas dos alertas | Boa hierarquia de indicadores, alertas e gráficos. O erro acusa falta de permissão para qualquer falha. |
| Monitoramento: Recuperação & DR | 5 | Um bloco vazio de 192 px | A tela pronta não foi vista (NÃO VERIFICADO). O carregamento não lembra o resultado final e o código usa nomes de tabela como rótulo. |
| Monitoramento: Fila de Scraping | 4 | Os 4 cartões de contagem | Informação útil por tarefa, mas a tela é longa demais, falha disfarçada de vazio e expurga sem confirmar. |
| Monitoramento: Particionamento | 5 | As barras de uso | Cartões claros e erro bem tratado. As recomendações ficam inacessíveis e os itens reconhecidos perdem leitura com 60% de opacidade. |
| Monitoramento: Simulador de Falhas | 5 | Dois botões amarelos | Funciona, mas abre quase vazia e com duas ações principais disputando. O resultado da simulação não foi visto. |
| Monitoramento: Disjuntores | 6 | Os selos coloridos de estado | Melhor explicação de estado do grupo, em português claro. A área de cartões não rola. |
| Monitoramento: Latência | 7 | Os 3 números do topo | Boa: resumo, tendência e lista com números alinhados. Pequenos ajustes de formato e do minigráfico. |
| Monitoramento: Auditoria de Execução | 3 | As faixas coloridas por gravidade | Só uns 4 eventos podem ser lidos, com até 8 selos cada, e a falha de consulta parece filtro sem resultado. |
| Monitoramento: Cookies do Vault | 7 | Os 3 cartões com ponto colorido | Boa: resumo por serviço e histórico que rola. Falta trocar health_status, WARNING e CRITICAL por português. |
| Monitoramento: Proxies | 6 | O botão amarelo e as chaves | Tabela clara com vazio útil. A chave não tem nome acessível e a falha de consulta convida a cadastrar o primeiro proxy. |
| Monitoramento: Triagem DLQ | 4 | O botão amarelo | A ideia de classificar a causa é boa. Em erro afirma que tudo está normal, e o lote dispara sem confirmar. |
| Monitoramento: Incidentes | 6 | O botão amarelo | Curta e direta, com erro tratado. Os textos sem acento derrubam a impressão de cuidado. |
| Monitoramento: Latência Motor | 4 | A frase de vazio | Só o estado vazio foi visto; a tela com dados fica NÃO VERIFICADA. Repete a aba Latência com outro recorte e disfarça erro de vazio. |
| Monitoramento: Rate Limits | 0 | A tela "Ops! Algo deu errado." | Queda já registrada (useSyncedState). O desenho da aba não pôde ser avaliado. |
| Monitoramento: Resiliência | 5 | Os números de antes e depois | Comparação antes e depois bem resolvida nos cartões. O gráfico de piores cenários não se lê e a tabela traz 300 linhas. |
| Monitoramento: Auto-Tuner | 6 | Os selos "revertida" à direita | É a única aba que confirma antes de aplicar ou reverter; bom modelo para as demais. O histórico espalha dado e selo nas pontas. |
| Monitoramento: Chaos | 4 | O nome técnico chaos_scrape_enabled | Chave que afeta produção sem confirmação, com nome de variável e emoji como estado. |
| Monitoramento: Monte Carlo | 6 | Os 3 pares de números | Compacta e legível no computador. Repete dados da aba Resiliência. |
| Monitoramento: Web Scrape | 5 | O botão Descobrir páginas esticado | Lista e detalhe lado a lado funcionam bem. O formulário tem 5 itens em 4 colunas e estados em inglês. |
| Monitoramento: Instagram | 5 | Exportar CSV em amarelo | Reúne conexão, coleta e leads em uma página só. Os leads, que são o que o vendedor quer, ficam no fim. |
| Monitoramento: DLQ Replay | 5 | O botão vermelho de reprocessar | Tem motivo e seleção por item, o que é bom. Usa vermelho para uma ação que não apaga nada e esconde falha de consulta. |
| Monitoramento: Histórico QA | 6 | Os 4 cartões de números | Números alinhados à direita e erro tratado. O cartão de token do CI vem antes do que se procura. |
| Monitoramento: Reaper | 0 | A tela "Ops! Algo deu errado." | Queda já registrada (useSyncedState). O desenho com dados não pôde ser avaliado. |
| Monitoramento: SLA | 5 | Os cartões vermelhos e amarelos | Conteúdo rico e com recomendação prática. São 5 painéis em um, com três seletores de período diferentes. |
| Monitoramento: Lusha × Apollo | 7 | Os 3 cartões comparativos | Boa: comparação direta, já em formato pt-BR. A terceira linha dos cartões é um traço sem rótulo. |
| Monitoramento: Rotinas HTTP | 6 | Os selos vermelhos de resposta | Explica bem por que existe e trata erro. É longa e mostra as mensagens de erro em inglês. |

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E037 | Devolver a rolagem às 6 listas do Monitoramento cortadas sem barra | Em 1366 px a lista Últimas execuções tem 2030 px de conteúdo em uma caixa de 420 px que não rola (1610 px inacessíveis); em Auditoria de Execução são 4500 px em 512 px, em Particionamento 2448 em 320 e em Disjuntores 818 em 538. | `src/components/lux/monitoring/AutomationStatusPanel.tsx:273` | A |
| E038 | Dar margem e largura máxima à página de Monitoramento | O conteúdo começa em x=0 e os cartões vão de borda a borda nas três larguras (375, 1366 e 1920 px), sem nenhum pixel de margem. | `src/pages/Monitoring.tsx:366` | A |
| E039 | Conter a página de Status Automações em 375 px com texto longo | No tela com texto longo em 375 px a página fica com 1238 px de largura, 863 px além da tela, porque a grade de cartões não limita a coluna. | `src/components/lux/monitoring/AutomationStatusPanel.tsx:222` | A |
| BL | Mostrar erro, e não lista vazia, quando a consulta falha em 6 abas do Monitoramento | Com todas as consultas falhando, 6 das 30 abas mostram a mensagem de vazio em 1366 px: Triagem DLQ diz "Todos os jobs estão sendo processados normalmente", Fila de Scraping mostra 4 cartões em 0 e "Nenhuma falha definitiva". | `src/components/lux/monitoring/DlqTriageView.tsx:30` | A |
| BL | Desenhar o carregamento de Recuperação & DR no formato da tela | Em 1366 px o carregamento é um único bloco vazio de 1366x192 px, enquanto a tela pronta tem 4 cartões em grade; no erro, o alerta não traz botão. | `src/components/lux/monitoring/SystemRecoveryPanel.tsx:256` | B |
| BL | Levar a barra de 30 abas a uma linha rolável no celular | Em 375 px as abas ocupam cerca de 15 linhas e o painel só começa em y=890, abaixo da primeira tela de 812 px; tocar numa aba não muda nada visível. | `src/pages/Monitoring.tsx:532` | A |
| BL | Mostrar busca, filtros, Exportar e Sincronizar só na aba Execuções | A busca, 2 filtros e 2 botões aparecem nas 30 abas, mas só afetam Execuções; nas outras 29, "Sincronizar" mostra o aviso "Buscando atualizações" sem atualizar o que está na tela. | `src/pages/Monitoring.tsx:383` | A |
| BL | Dar nome aos controles sem rótulo do Monitoramento | A busca, os 2 filtros nativos de 18 px de altura, o menu de 3 pontos (12 por página em Execuções), a chave Ativo de cada proxy e o botão de atualizar do SLA não têm nome acessível. NÃO VERIFICADO VISUALMENTE | `src/pages/Monitoring.tsx:383` | M |
| BL | Encolher o botão Voltar ao app para a largura do texto | O botão ocupa a largura inteira (1366 px em 1366 e 1920 px em 1920), com o texto no centro e uma faixa amarela de ponta a ponta quando o mouse passa. | `src/pages/Monitoring.tsx:367` | M |
| BL | Unificar o tamanho do título principal dos painéis do Monitoramento | O mesmo papel de título de painel aparece em 5 tamanhos em 1366 px: 24 px em SLA, Rotinas HTTP e Web Scrape, 20 em Status e Saúde, 18 em Trilha e Disjuntores, 16 em Latência e Chaos e 14 em Triagem, Proxies e Incidentes. | `src/components/lux/monitoring/SlaCompliancePanel.tsx:70` | M |
| BL | Corrigir os cartões de execução: altura, ícone encolhido e relógio girando | No tela com texto longo em 1366 px cartões da mesma linha têm 258 e 210 px de altura, o ícone de estado encolhe de 16 para cerca de 7 px com nome de 80 letras e o relógio de execução gira sem parar. | `src/pages/Monitoring.tsx:721` | M |
| BL | Tirar a paginação de dentro da grade de execuções | O bloco "Anterior, Página 1 de N, Próxima" é o último item da grade de 3 colunas em 1366 px, ocupando a vaga de um cartão em vez de ficar centralizado sob a lista. | `src/pages/Monitoring.tsx:712` | M |
| BL | Paginar tarefas e falhas da Fila de Scraping e mostrar o erro inteiro | A aba empilha até 50 tarefas e 50 falhas e chega a 6652 px em 1366 e 8075 px em 375; as mensagens de erro são cortadas (213 de 306 px visíveis) sem reticências nem dica. | `src/components/lux/monitoring/ScrapeQueuePanel.tsx:24` | M |
| BL | Acertar o eixo e a legenda do gráfico de piores cenários da Resiliência | Em 1366 px os 20 nomes do eixo aparecem inclinados a 30 graus em cerca de 16 px, cortados embaixo e à esquerda, e a legenda Atual/Baseline é desenhada por cima deles. | `src/components/lux/monitoring/ResilienceReport.tsx:194` | M |
| BL | Padronizar datas, legendas e referências dos gráficos de SLA, QA e Disjuntores | Em 1366 px a Tendência SLA mostra datas 2026-12-23, as legendas de 4 gráficos saem em 16 px contra 11 px dos eixos e, no Histórico de SLA, os rótulos p95 de até 4 filas se sobrepõem no canto direito. | `src/components/lux/monitoring/SlaTrendChart.tsx:94` | B |
| BL | Evitar que o ponto final do minigráfico de latência vire uma elipse | Em 1366 px o desenho de 240 unidades é esticado para cerca de 1290 px, e o ponto do valor atual fica achatado e cortado na borda direita. | `src/components/lux/monitoring/LatencySparkline.tsx:80` | B |
| BL | Reorganizar o formulário do Web Scrape em uma linha de ações | Em 1366 px a grade tem 4 colunas para 5 itens, e "Descobrir páginas" cai sozinho na segunda linha esticado em 876 px; os rótulos são "Wait (ms)" e "Max bytes" com o valor 2097152. | `src/components/lux/monitoring/WebScrapeView.tsx:86` | M |
| BL | Juntar os dois avisos vazios do Simulador de Falhas | Em 1366 px a aba abre com dois cartões vazios empilhados que só repetem "Clique em..." e com dois botões principais amarelos ao mesmo tempo. | `src/components/lux/monitoring/ResilienceSimulatorPanel.tsx:83` | B |
| BL | Fechar a linha de filtros da Trilha de Auditoria e clarear os identificadores | Em 1366 px a grade de 6 colunas recebe 7 vagas, então "25 por página" cai sozinho na segunda linha; os identificadores têm 10 px com opacidade de 40% e 60%. | `src/components/lux/monitoring/AuditTrailPanel.tsx:105` | B |
| BL | Acentuar os textos de Incidentes, Erros do Cliente, Instagram e Chaos | Onze trechos visíveis ou lidos por leitor de tela estão sem acento em 4 abas, como "Internos por padrao. So aparecem na pagina publica" e "no periodo"; em Erros do Cliente o seletor de 130 px ainda corta "Últimos 7 dias". | `src/components/lux/monitoring/IncidentsPanel.tsx:90` | M |
| BL | Traduzir estados e nomes técnicos crus do Monitoramento | As abas mostram valores do banco em inglês: started, succeeded, dead e retrying em Status, Auditoria e Web Scrape, google_maps como origem, health_status em Cookies, db_health_snapshots em Recuperação e chaos_scrape_enabled como nome da chave. | `src/components/lux/monitoring/AutomationStatusPanel.tsx:329` | M |
| BL | Adotar um só nome para a fila de falhas definitivas e para a raspagem | O mesmo conceito aparece como "Dead Letter Queue", "Dead-Letter Queue", "Dead-letter" e "DLQ" em 9 arquivos, e a raspagem como "Scrape", "Scraping", "Web Scrape" e "Scrape (legado)". | `src/components/lux/monitoring/AutomationStatusPanel.tsx:219` | M |
| BL | Formatar porcentagens e durações do Monitoramento em pt-BR | Em 1366 px as abas mostram "73.3%", "100.00%", "+300.00pp", "45.0s" e "6.8m", com ponto decimal, enquanto Lusha × Apollo mostra "100,0%". | `src/components/lux/monitoring/ApiLatencyPanel.tsx:30` | M |
| BL | Quebrar em duas linhas os cabeçalhos que estouram o celular em 5 abas | Em 375 px o cabeçalho com título e botões na mesma linha alarga a página para 553 px em SLA, 499 em Triagem DLQ, 424 em Web Scrape, 412 em Saúde do Banco e 389 em Fila de Scraping; em Disjuntores não alarga, mas espreme o título em 3 linhas. | `src/components/lux/monitoring/SlaCompliancePanel.tsx:68` | A |
| BL | Dar rolagem própria à tabela do Monte Carlo e aos filtros do Histórico QA no celular | Em 375 px a tabela de 6 colunas do Monte Carlo leva a página a 505 px e a barra de 7 tipos do Histórico QA a 470 px, cortando "Typecheck" e as colunas Δ, p95 e DLQ. | `src/components/lux/monitoring/MonteCarloReportPanel.tsx:111` | M |
| BL | Trocar o 0 por traço enquanto os indicadores de Status carregam ou falham | Em 1366 px os 4 cartões do topo mostram 0 durante o carregamento e no erro, e o texto "0 falha(s) nas últimas 24h" aparece logo acima de "Falha ao carregar contagem de falhas". | `src/components/lux/monitoring/AutomationStatusPanel.tsx:174` | A |
| BL | Pedir confirmação antes de expurgar, reprocessar em massa e ligar falhas em produção | Seis ações de efeito amplo disparam no primeiro clique, entre elas "Expurgar agora", que fica a 8 px de "Reprocessar todas", e "Reprocessar lote", que manda até 500 itens. NÃO VERIFICADO VISUALMENTE | `src/components/lux/monitoring/ScrapeQueuePanel.tsx:191` | A |
| BL | Dizer o motivo real quando a aba Saúde do Banco falha | Qualquer erro troca a aba inteira por um cartão de 102 px que afirma "Este painel é restrito a administradores", sem botão para tentar de novo. | `src/components/lux/monitoring/DbHealthDashboard.tsx:73` | M |

### Achados que atravessam o sistema

| Etapa | Achado | Problema | Evidência | Impacto |
|---|---|---|---|---|
| E122 | Pedir confirmação ao apagar execução de QA, resto de empresa, foto e autorização OAuth | 5 ações de apagar em 4 arquivos executam no primeiro clique. | `src/components/lux/monitoring/QaHistoryPanel.tsx:504` | A |
| E123 | Trocar o erro técnico por mensagem que diga o que fazer | Mais de 100 pontos mostram a mensagem crua do servidor, e 25 avisos têm só o título "Erro". | `src/components/lux/ScrapeResultsView.tsx:149` | A |
| E128 | Dar teclado aos cartões clicáveis de Monitoramento, IPC, Oráculo e Stakeholders | 4 cartões ou etiquetas em 4 telas respondem só ao clique do mouse. | `src/pages/Monitoring.tsx:720` | A |
| E133 | Traduzir os códigos internos que aparecem na tela | Cerca de 40 pontos imprimem o valor do banco, como `google_maps`, `discovery`, `owner`, `create` e `scrape_queue`. | `src/components/lux/companies/CompanyTableRow.tsx:127` | A |
| E134 | Traduzir os textos em inglês das telas do dia a dia | O Dashboard tem um cartão inteiro em inglês ("API Health", "Operational", "View Settings"), e outras telas misturam os dois idiomas. | `src/components/lux/DashboardView.tsx:121` | A |
| BL | Tornar as dicas de Estágio e Score acessíveis sem mouse | 2 cabeçalhos explicam o cálculo só ao passar o mouse, sobre um texto que não recebe foco. | `src/components/lux/CompaniesView.tsx:662` | B |
| BL | Citar o nome do item nas confirmações genéricas | 14 confirmações têm título genérico, como "Excluir este resultado?" ou "Encerrar esta sessão?", e parte delas não diz qual item nem na descrição. NÃO VERIFICADO VISUALMENTE | `src/components/lux/ScrapeResultsView.tsx:551` | M |
| BL | Trocar a caixa de confirmação do navegador pela do sistema | 2 remoções usam o `confirm()` do navegador, enquanto o resto usa a janela do sistema. NÃO VERIFICADO VISUALMENTE | `src/components/lux/settings/AuditLogStreamPanel.tsx:194` | M |
| BL | Deixar um único título principal por página | 14 telas usam h2 no título e o único h1 delas é o logotipo do menu; outras 9 ficam com 2 h1. | `src/components/lux/layout/Sidebar.tsx:115` | M |
| BL | Repor os acentos nos botões de paginação | Os 4 botões de paginação dizem "Pagina anterior" e "Proxima pagina" ao leitor de tela. | `src/components/lux/CompanyPagination.tsx:34` | B |
| BL | Chamar a nota de "Score IPC" em todas as telas | A mesma nota aparece como "IPC Score", "Score" e "Score IPC". | `src/components/lux/CompaniesView.tsx:667` | M |
| BL | Escrever o plural certo no lugar de "(s)" | 161 linhas em 81 arquivos usam atalho de plural, como "69 empresa(s)", "30 contato(s)" e "220 erro(s) em 220 requisição(ões)". | `src/components/lux/companies/LifecycleFunnel.tsx:52` | M |
| BL | Mostrar porcentagem e decimal com vírgula | 90 usos de `toFixed` em 38 arquivos geram número com ponto, como "43.24%", "100.00%" e "5.0%", às vezes ao lado de "99,9%". | `src/components/lux/AnalyticsView.tsx:88` | M |
| BL | Padronizar data e tempo relativo | Convivem pelo menos 4 formatos: "23/12/2026", "20 dez", "23 dez 09:30" e "20 dez 09:35:11"; nas notificações o tempo vem sem "há". | `src/components/lux/deals/DealCard.tsx:101` | M |
| BL | Juntar os formatadores repetidos num lugar só | Há pelo menos 9 funções de moeda e 18 de data escritas dentro de componentes, embora exista `formatMoney`. NÃO VERIFICADO VISUALMENTE | `src/lib/money.ts:41` | M |
| BL | Usar maiúscula só na primeira palavra de títulos e botões | A varredura achou 325 candidatos com maiúscula em cada palavra, e na mesma tela convivem "Nova Campanha" e "Novo template". | `src/components/lux/CampaignsView.tsx:360` | B |
| BL | Unificar o cartão de indicador | Há pelo menos 14 versões do cartão de número, com rótulo ora em caixa alta, ora normal, e número em fontes e tamanhos diferentes. | `src/components/lux/StatsGrid.tsx:168` | M |
| BL | Unificar a barra de busca e dar nome ao campo | 22 campos de busca são montados à mão, com alturas e recuos diferentes, e 16 deles não têm rótulo. | `src/components/lux/CompanyFilters.tsx:216` | M |
| BL | Unificar a paginação | Há 8 versões de paginação, umas com texto "Anterior", outras só com seta. NÃO VERIFICADO VISUALMENTE | `src/components/lux/CompanyPagination.tsx:34` | M |
| BL | Desligar as animações decorativas que nunca param | 21 animações com `repeat: Infinity` em 11 arquivos, parte delas indicador de carregamento, e outras com animate-pulse ou animate-ping continuam rodando, como o logotipo que gira a cada 20 s e os pontos que pulsam. NÃO VERIFICADO VISUALMENTE | `src/components/lux/layout/Sidebar.tsx:105` | M |
| BL | Nomear os botões que mostram só ícone | 12 botões de ícone em 9 arquivos não têm texto nem `aria-label`. | `src/components/lux/CampaignsView.tsx:579` | M |
| BL | Ligar cada rótulo ao seu campo em campanha, workflow e novo negócio | O rótulo aparece ao lado do campo, mas não está ligado a ele em campanha, workflow, novo negócio e dados da empresa. | `src/components/automation/WorkflowEditor.tsx:131` | A |

### Fundação e componentes base

| Etapa | Achado | Contagem | Evidência |
|---|---|---|---|
| E001 | Fazer a barra de abas rolar dentro dela mesma no celular | 5 telas com rolagem lateral medida em 375 px | `src/components/ui/tabs.tsx:15` |
| E002 | Devolver a forma quadrada à caixa de seleção | 1 componente, presente em toda tabela com seleção | `src/components/ui/checkbox.tsx:14` |
| E003 | Usar um anel de foco só, sem mudar a forma do elemento | 2 regras globais para o mesmo estado | `src/index.css:474` |
| E004 | Dar espaço para o fim da página aparecer acima da barra inferior | 1 regra global contra 1 classe | `src/index.css:768` |
| E005 | Aplicar a fonte do sistema aos avisos | 58 arquivos importam `sonner` | `src/components/ui/sonner.tsx:16` |
| E040 | Criar os 8 papéis de texto como utilitários | 2.946 usos; 68% dentro da escala | `tailwind.config.ts:17` |
| E041 | Reduzir os raios a quatro valores | 957 usos; 79% dentro da escala | `tailwind.config.ts:81` |
| E042 | Definir três sombras e um brilho com nome | 93 usos; 55% dentro da escala | `src/index.css:509` |
| E043 | Nomear a escala de camadas | 55 usos; 10 arbitrários em 8 arquivos | `src/components/ui/toast.tsx:17` |
| E044 | Criar os tokens de movimento | 60 durações soltas em 35 arquivos | `src/pages/Index.tsx:269` |
| E045 | Respeitar a opção de reduzir movimento nas animações em JavaScript | 0 usos de `MotionConfig` | `src/App.tsx:386` |
| E046 | Criar cores de texto legíveis para sucesso, alerta, erro e primária | 177 de 468 combinações calculadas ficam abaixo do mínimo | `src/index.css:49` |
| E047 | Escurecer a borda dos campos até ela ser vista | 12 temas, todos abaixo de 3:1 | `src/index.css:30` |
| E048 | Trocar o texto branco por escuro nos botões cheios que reprovam | 10 combinações de tema e botão | `src/index.css:28` |
| E049 | Criar seis cores de categoria para gráficos e etiquetas | 81 cores escritas à mão em 17 arquivos | `src/hooks/useThemeColors.ts:53` |
| E050 | Fixar uma largura máxima única para o conteúdo | 142 usos de `max-w-*` em 107 arquivos | `src/pages/Index.tsx:201` |
| E051 | Trocar negrito 700 e 900 por 600 | 139 usos em 73 arquivos | `src/components/lux/monitoring/JobDetailsSheet.tsx:326` |
| E052 | Carregar só os pesos de fonte usados | 8 pesos carregados, 4 necessários | `src/index.css:1` |
| E053 | Carregar a fonte pelo HTML em vez de importar dentro do CSS | 1 `@import`, 0 `preconnect` | `src/index.css:1` |
| E054 | Subir para 12 px todo texto menor que isso | 906 usos: 10 px 559, 11 px 269, 9 px 74, 8 px 4 | `src/components/lux/campaigns/CampaignTrackingDrawer.tsx:271` |
| E055 | Tirar a fonte de código dos números e nomes | 394 usos em 132 arquivos | `src/components/lux/StatsGrid.tsx:214` |
| E056 | Tirar a caixa alta espaçada de cabeçalhos e rótulos | 146 `uppercase` e 123 `tracking-wide*` | `src/components/lux/CompaniesView.tsx:656` |
| E057 | Dar tamanho legível aos ícones ao lado de texto | 547 ícones de 8 a 12 px em 144 arquivos | `src/components/lux/CampaignsView.tsx:40` |
| E058 | Trocar os cantos muito arredondados pelo raio de card | 96 usos em cerca de 40 arquivos | `src/components/lux/monitoring/JobDetailsSheet.tsx:325` |
| E059 | Trocar as sombras escritas à mão pelas três nomeadas | 43 usos | `src/components/lux/auth/LoginCard.tsx:137` |
| E060 | Animar só cor e posição, nunca tudo | 59 usos em 39 arquivos | `src/components/ui/button-variants.ts:4` |
| E061 | Usar as três durações no framer-motion | 60 usos em 35 arquivos | `src/pages/Index.tsx:269` |
| E062 | Trocar a paleta crua por cor com significado | 492 usos em 64 arquivos | `src/components/lux/LushaIntelligenceView.tsx:1202` |
| E063 | Tirar a transparência do texto suave | 60 usos em 42 arquivos | `src/components/lux/NotificationsPanel.tsx:268` |
| E064 | Acrescentar os tamanhos compactos ao botão base | 30 botões com altura forçada na própria linha; 58% das alturas dentro da escala | `src/components/ui/button-variants.ts:17` |
| E065 | Dar ao selo um tamanho único que não quebra linha | 134 de 361 selos com letra própria | `src/components/ui/badge-variants.ts:4` |
| E066 | Reduzir o título padrão do card de 24 para 16 px | 84 de 111 usos com tamanho próprio | `src/components/ui/card.tsx:19` |
| E067 | Trazer os espaços soltos para a escala | 741 usos | `src/components/lux/CompaniesView.tsx:574` |
| E068 | Padronizar o respiro interno do card em 16 px | 68 de 245 usos com respiro próprio | `src/components/ui/card.tsx:12` |
| E069 | Unir a classe glass e o componente Card em um só acabamento | 245 usos de `glass` e 147 de `Card` | `src/index.css:518` |
| E070 | Evitar que o iPhone dê zoom ao tocar em lista e texto longo | 90 `Select` e todos os `Textarea` | `src/components/ui/select.tsx:20` |
| E071 | Definir o rótulo de campo em 12 px no componente | 157 de 267 usos em 44 arquivos | `src/components/ui/label.tsx:7` |
| E072 | Limitar a altura do modal e dar três larguras fixas | 42 de 47 modais sem altura máxima; 29 larguras próprias | `src/components/ui/dialog.tsx:39` |
| E073 | Abrir a gaveta em tela cheia no celular | 12 de 12 gavetas com largura própria | `src/components/ui/sheet.tsx:41` |
| E074 | Compactar a tabela base e fixar o cabeçalho | 18 usos em 15 arquivos | `src/components/ui/table.tsx:49` |
| E075 | Migrar as tabelas feitas à mão para a tabela base | 20 `<table>` em 17 arquivos de tela | `src/components/lux/CompaniesView.tsx:650` |
| E076 | Encolher o estado vazio e parar as animações dele | 35 usos em 27 arquivos | `src/components/lux/EmptyState.tsx:52` |
| E077 | Fazer o erro de carregamento ocupar o lugar do dado e dizer o que fazer | 45 usos em 38 arquivos | `src/components/lux/DataError.tsx:23` |
| E078 | Usar um esqueleto de carregamento só, com uma animação | 176 usos de `Skeleton` e 14 de `skeleton-shimmer` | `src/index.css:795` |
| E079 | Mostrar o erro embaixo do campo em todos os formulários | 24 usos em 2 arquivos | `src/components/lux/FieldError.tsx:9` |
| E080 | Usar um sistema de avisos só | 70 e 58 arquivos | `src/App.tsx:386` |
| E081 | Trocar botões feitos à mão pelo botão base | 103 usos em 61 arquivos | `src/components/lux/StakeholderFinderView.tsx:380` |
| E082 | Criar um cabeçalho de página único | 47 títulos de página em 43 arquivos | `src/components/lux/CompaniesView.tsx:561` |
| E105 | Mostrar o esqueleto da própria tela ao carregar | 4 telas | `src/components/lux/ViewSkeleton.tsx:5` |
| E145 | Barrar no lint tamanho de texto fora da escala | 0 regras de estilo no lint | `eslint.config.js:21` |
| E146 | Barrar no lint cor fora do tema | 0 regras de cor no lint | `eslint.config.js:21` |
| E147 | Barrar no lint medida, sombra e camada escritas à mão | 10 camadas, 30 sombras e 59 `transition-all` na base atual | `eslint.config.js:21` |
| E148 | Testar o contraste dos 12 temas a cada mudança | 177 de 468 combinações abaixo do mínimo | `src/index.css:24` |
| E149 | Testar rolagem lateral nas três larguras | 0 testes de largura | `playwright.config.ts:6` |
| E150 | Publicar a página de referência do padrão visual | 0 páginas de referência | `src/App.tsx:277` |
| BL | Remover do CSS as classes de efeito que ninguém usa | 0 usos de `btn-glow`, `btn-press`, `icon-spin`, `ripple-effect`, `gradient-border`, `stagger-item`, `live-indicator` e `focus-ring` | `src/index.css:831` |
| BL | Tirar gradiente e brilho de texto das telas de trabalho | 33 usos em cerca de 24 arquivos | `src/components/lux/deals/DealCard.tsx:69` |
| BL | Unificar a barra de progresso em 8 px | 11 usos do componente e 6 barras à mão | `src/components/ui/progress.tsx:12` |

---

## 6. As 10 heurísticas de Nielsen

| # | Heurística | Situação | O que se viu | Etapas |
|---|---|---|---|---|
| 1 | Visibilidade do estado | **ruim** | 0 no lugar de carregando ou erro em Pipeline, Workflows, Campanhas, Stakeholders, Mapa e Automações; falha igual a lista vazia em 6 abas do Monitoramento | E077, E105, BL, E113 |
| 2 | Linguagem do usuário | **ruim** | "google_maps", "API Health", "Firmographics", "Open rate", "jobs" | E133, E134 |
| 3 | Controle e liberdade | regular | Exclusão sem confirmação; nova empresa sem Cancelar | E018, E122 |
| 4 | Consistência | **ruim** | 2 sistemas de aviso, 2 de esqueleto, 3 tamanhos de título de página, nomes diferentes para a mesma tela | E080, E082, BL |
| 5 | Prevenção de erro | **ruim** | X sobre a lixeira; nome do negócio selecionado ao abrir; disparo com 1 clique | E015, E084, E111 |
| 6 | Reconhecer em vez de lembrar | boa | Menu com ícone e nome, busca rápida; caixa de seleção parece botão de rádio | E002 |
| 7 | Eficiência | regular | Atalhos e busca global bons; 5 linhas por tela em Empresas, cartões fora do teclado | E086, BL |
| 8 | Desenho enxuto | regular | Brilho, degradê e 21 animações contínuas competem com o dado | BL, E059 |
| 9 | Sair do erro | regular | Bom em Automações, redefinir senha e 404; texto técnico do servidor em outras | E123, BL |
| 10 | Ajuda | boa | Central de Ajuda com busca e contato; textos sem acento | E139 |


---

## 7. Cobertura

### 7.1 Rotas e telas

"Visto" = capturado em 375, 1366 e 1920 px.

| Rota | Tela | Situação |
|---|---|---|
| `/` | Dashboard | auditada, vista |
| `/?view=analytics` | Analytics | auditada, vista |
| `/?view=icp` | Configurar IPC | auditada, vista |
| `/?view=companies` | Empresas | auditada, vista |
| `/?view=intent` | Sinais de intenção | auditada, vista |
| `/?view=stakeholders` | Stakeholders | auditada, vista |
| `/?view=lusha` | Oráculo | auditada, vista |
| `/?view=espelho` | Fornecedores e Transportadoras | auditada, vista |
| `/?view=deals` | Pipeline | auditada, vista |
| `/?view=workflows` | Workflows | auditada, vista |
| `/?view=gmaps` | Google Maps | auditada, vista |
| `/?view=scrape-results` | Resultados de raspagem | auditada, vista |
| `/?view=map` | Mapa de Empresas | auditada, vista |
| `/?view=campaigns` | Campanhas | auditada, vista |
| `/?view=suppressions` | Lista de Supressão | auditada, vista |
| `/?view=ai-agent` | Agente IA | auditada, vista |
| `/?view=automations` | Automações (Tempo Real) | auditada, vista |
| `/?view=organizations` | Workspaces | auditada, vista |
| `/admin/companies` | Empresas (Admin) | auditada, vista |
| `/admin/plataforma` | Plataforma (Admin) | auditada, vista |
| `/settings/cnpj` | Enriquecimento por CNPJ | auditada, vista |
| `/?view=integrations` | API & Webhooks | auditada, vista |
| `/?view=org-violations` | Violações de Organização | auditada, vista |
| `/?view=rls-discovery` | RLS Discovery | auditada, vista |
| `/?view=monitoring` | Status do Sistema | auditada, vista |
| `/monitoring` | Monitoramento Técnico | auditada, vista |
| `/?view=settings` | Configurações | auditada, vista |
| `/?view=recycle-bin` | Lixeira | auditada, vista |
| `/login` | Entrar | auditada, vista |
| `/.lovable/oauth/consent` | Autorizar aplicativo | auditada pelo código; na captura abriu a tela de entrada, por falta de sessão ou convite válido |
| `/reset-password` | Redefinir senha | auditada, vista |
| `/invite/:token` | Convite | auditada pelo código; na captura abriu a tela de entrada, por falta de sessão ou convite válido |
| `/survey/:token` | Pesquisa de satisfação | auditada, vista |
| `/status` | Status público | auditada, vista |
| `/ajuda` | Central de Ajuda | auditada, vista |
| `/privacidade` | Privacidade | auditada, vista |
| `/embed/bi` | Painel incorporado | auditada, vista |
| `*` | Página não encontrada | auditada, vista |
| `/lusha` | redireciona para `/?view=lusha` | auditada pelo código |
| `/espelho` | redireciona para `/?view=espelho` | auditada pelo código |

### 7.2 Abas do Monitoramento Técnico

30 de 30 abas auditadas, nas 3 larguras: Status Automações; Execuções; Trilha de Auditoria; Erros do Cliente; Saúde do Banco; Recuperação & DR; Fila de Scraping; Particionamento; Simulador de Falhas; Disjuntores; Latência; Auditoria de Execução; Cookies do Vault; Proxies; Triagem DLQ; Incidentes; Latência Motor; Rate Limits; Resiliência; Auto-Tuner; Chaos; Monte Carlo; Web Scrape; Instagram; DLQ Replay; Histórico QA; Reaper; SLA; Lusha × Apollo; Rotinas HTTP.

### 7.3 Componentes compartilhados

Todos lidos no código; os que aparecem em tela também foram vistos nas capturas. "Etapas" = quantas do plano mexem no arquivo.

| Componente | Arquivos que importam | Etapas | Situação |
|---|---|---|---|
| `src/components/ui/alert-dialog.tsx` | 12 | 1 | auditado |
| `src/components/ui/alert.tsx` | 7 | — | auditado |
| `src/components/ui/avatar.tsx` | 5 | — | auditado |
| `src/components/ui/badge-variants.ts` | 1 | 1 | auditado |
| `src/components/ui/badge.tsx` | 147 | — | auditado |
| `src/components/ui/breadcrumb.tsx` | 1 | — | auditado |
| `src/components/ui/button-variants.ts` | 3 | 2 | auditado |
| `src/components/ui/button.tsx` | 183 | — | auditado |
| `src/components/ui/card.tsx` | 74 | 4 | auditado |
| `src/components/ui/checkbox.tsx` | 8 | 1 | auditado |
| `src/components/ui/command.tsx` | 2 | — | auditado |
| `src/components/ui/dialog.tsx` | 42 | 1 | auditado |
| `src/components/ui/dropdown-menu.tsx` | 6 | — | auditado |
| `src/components/ui/input-otp.tsx` | 1 | — | auditado |
| `src/components/ui/input.tsx` | 85 | 2 | auditado |
| `src/components/ui/label.tsx` | 64 | 1 | auditado |
| `src/components/ui/popover.tsx` | 3 | — | auditado |
| `src/components/ui/progress.tsx` | 10 | — | auditado |
| `src/components/ui/scroll-area.tsx` | 24 | 1 | auditado |
| `src/components/ui/select.tsx` | 51 | 2 | auditado |
| `src/components/ui/separator.tsx` | 5 | — | auditado |
| `src/components/ui/sheet.tsx` | 12 | 1 | auditado |
| `src/components/ui/skeleton.tsx` | 44 | 1 | auditado |
| `src/components/ui/slider.tsx` | 4 | — | auditado |
| `src/components/ui/sonner.tsx` | 1 | 1 | auditado |
| `src/components/ui/switch.tsx` | 30 | — | auditado |
| `src/components/ui/table.tsx` | 15 | 1 | auditado |
| `src/components/ui/tabs.tsx` | 15 | 2 | auditado |
| `src/components/ui/textarea.tsx` | 17 | 1 | auditado |
| `src/components/ui/toast.tsx` | 1 | 1 | auditado |
| `src/components/ui/toaster.tsx` | 1 | 1 | auditado |
| `src/components/ui/tooltip.tsx` | 12 | — | auditado |
| `src/components/lux/AIAgentView.tsx` | 0 | 4 | auditado |
| `src/components/lux/ActivityFeed.tsx` | 1 | 2 | auditado |
| `src/components/lux/AddCompanyDialog.tsx` | 1 | 4 | auditado |
| `src/components/lux/AnalyticsView.tsx` | 0 | 3 | auditado |
| `src/components/lux/AppBreadcrumbs.tsx` | 1 | 1 | auditado |
| `src/components/lux/AutoTopProgressBar.tsx` | 1 | — | auditado |
| `src/components/lux/AutomationsList.tsx` | 1 | 3 | auditado |
| `src/components/lux/CampaignsView.tsx` | 0 | 11 | auditado |
| `src/components/lux/ChangelogDialog.tsx` | 1 | 1 | auditado |
| `src/components/lux/CommandPalette.tsx` | 1 | — | auditado |
| `src/components/lux/CompaniesMapView.tsx` | 0 | 2 | auditado |
| `src/components/lux/CompaniesView.tsx` | 0 | 12 | auditado |
| `src/components/lux/CompanyDetailModal.tsx` | 1 | 8 | auditado |
| `src/components/lux/CompanyFilters.tsx` | 1 | 3 | auditado |
| `src/components/lux/CompanyOpenHours.tsx` | 1 | — | auditado |
| `src/components/lux/CompanyPagination.tsx` | 1 | — | auditado |
| `src/components/lux/CompanyPicker.tsx` | 1 | — | auditado |
| `src/components/lux/CompanyReviewsList.tsx` | 1 | 2 | auditado |
| `src/components/lux/CompanyTable.tsx` | 1 | 6 | auditado |
| `src/components/lux/ConnectionStatus.tsx` | 1 | 1 | auditado |
| `src/components/lux/DashboardView.tsx` | 0 | 2 | auditado |
| `src/components/lux/DataError.tsx` | 38 | 1 | auditado |
| `src/components/lux/DealsView.tsx` | 0 | 6 | auditado |
| `src/components/lux/DemoNotice.tsx` | 5 | — | auditado |
| `src/components/lux/DemoRouteBanner.tsx` | 1 | — | auditado |
| `src/components/lux/EditCompanyDialog.tsx` | 1 | 3 | auditado |
| `src/components/lux/EmailSuppressionsView.tsx` | 0 | 1 | auditado |
| `src/components/lux/EmptyState.tsx` | 27 | 5 | auditado |
| `src/components/lux/EnrichmentCostPanel.tsx` | 1 | 2 | auditado |
| `src/components/lux/EnrichmentFunnel.tsx` | 1 | 1 | auditado |
| `src/components/lux/ErrorBoundary.tsx` | 2 | 1 | auditado |
| `src/components/lux/EspelhoView.tsx` | 0 | 2 | auditado |
| `src/components/lux/FalhaDaTela.tsx` | 1 | — | auditado |
| `src/components/lux/FieldError.tsx` | 2 | 1 | auditado |
| `src/components/lux/GmapsScraperView.tsx` | 0 | 2 | auditado |
| `src/components/lux/GradientAvatar.tsx` | 2 | — | auditado |
| `src/components/lux/ICPConfigView.tsx` | 0 | 4 | auditado |
| `src/components/lux/IntegrationsView.tsx` | 0 | 2 | auditado |
| `src/components/lux/IntentSignalsView.tsx` | 0 | 6 | auditado |
| `src/components/lux/KeyboardShortcutsDialog.tsx` | 1 | — | auditado |
| `src/components/lux/LushaIntelligenceView.tsx` | 0 | 5 | auditado |
| `src/components/lux/LuxImage.tsx` | 4 | — | auditado |
| `src/components/lux/MessageComposerDialog.tsx` | 1 | 1 | auditado |
| `src/components/lux/NotificationsPanel.tsx` | 1 | 5 | auditado |
| `src/components/lux/OnboardingTour.tsx` | 1 | 1 | auditado |
| `src/components/lux/OrgErrorBanner.tsx` | 1 | — | auditado |
| `src/components/lux/OrgProxiesView.tsx` | 1 | — | auditado |
| `src/components/lux/OrgViolationsView.tsx` | 0 | 1 | auditado |
| `src/components/lux/OrganizationsView.tsx` | 0 | — | auditado |
| `src/components/lux/PageTransition.tsx` | 1 | 2 | auditado |
| `src/components/lux/PlacesApiNewToggle.tsx` | 1 | — | auditado |
| `src/components/lux/PlacesApiUsageCard.tsx` | 1 | — | auditado |
| `src/components/lux/ProxyFormDialog.tsx` | 1 | — | auditado |
| `src/components/lux/QuickActions.tsx` | 1 | 2 | auditado |
| `src/components/lux/RecycleBinView.tsx` | 0 | 2 | auditado |
| `src/components/lux/SafeHTML.tsx` | 1 | — | auditado |
| `src/components/lux/ScrapeResultsView.tsx` | 0 | 5 | auditado |
| `src/components/lux/SeloVisibilidade.tsx` | 2 | 3 | auditado |
| `src/components/lux/SettingsView.tsx` | 0 | 1 | auditado |
| `src/components/lux/StakeholderFinderView.tsx` | 0 | 7 | auditado |
| `src/components/lux/StatsGrid.tsx` | 1 | 4 | auditado |
| `src/components/lux/StepProgress.tsx` | 1 | — | auditado |
| `src/components/lux/StickySaveBar.tsx` | 2 | — | auditado |
| `src/components/lux/ThemeToggle.tsx` | 1 | — | auditado |
| `src/components/lux/TopProgressBar.tsx` | 1 | — | auditado |
| `src/components/lux/UnsavedChangesDialog.tsx` | 1 | — | auditado |
| `src/components/lux/ViewSkeleton.tsx` | 4 | 1 | auditado |
| `src/components/lux/VoltarAoApp.tsx` | 4 | — | auditado |
| `src/components/lux/WorkflowsView.tsx` | 0 | 6 | auditado |
| `src/components/lux/ai-stream.ts` | 1 | — | auditado |
| `src/components/lux/company-filters-utils.ts` | 10 | — | auditado |
| `src/components/lux/view-skeleton-map.tsx` | 1 | — | auditado |
| `src/components/lux/layout/Header.tsx` | 1 | 1 | auditado |
| `src/components/lux/layout/MobileBottomNav.tsx` | 1 | — | auditado |
| `src/components/lux/layout/Sidebar.tsx` | 1 | 4 | auditado |
| `src/components/lux/layout/nav-items.ts` | 4 | 2 | auditado |
| `src/components/lux/skeletons/DashboardSkeleton.tsx` | 2 | — | auditado |
| `src/components/lux/skeletons/SkeletonPrimitives.tsx` | 4 | 1 | auditado |
| `src/components/lux/skeletons/ViewSkeletons.tsx` | 1 | — | auditado |

---

## 8. Fora de escopo

Defeitos de funcionamento achados no caminho. Não viraram etapa.

### 8.1 Telas que caem (confirmado, rodando o sistema)

Causa comum: `src/hooks/useSyncedState.ts:15` compara o valor recebido por identidade. Quando a tela entrega um objeto criado de novo a cada desenho, o ciclo não termina e o React derruba a página (erro #301).

| Tela | Quando cai | Evidência |
|---|---|---|
| Monitoramento, aba Rate Limits | sempre, mesmo sem dados | `src/components/lux/monitoring/OrgRateLimitsView.tsx:14` |
| Monitoramento, aba Reaper | quando há configuração de alerta salva | `src/components/lux/monitoring/ReaperAlertSettingsCard.tsx:58` |
| Configurações | quando a organização tem perfil de aquecimento de e-mail | `src/components/lux/settings/WarmupPanel.tsx:31` |

### 8.2 Informação que pode enganar

- Dashboard: os selos "Operational", "Online", "RLS Isolation active" e **"SOC 2 Compliant Path"** são fixos, sem dado por trás. O de SOC 2 é uma alegação de conformidade: confirme ou retire (`src/components/lux/DashboardView.tsx:163`).
- Status do Sistema e Configurações: selos "Conectado" fixos (`src/components/lux/SettingsView.tsx:51`).
- Agente IA: gravar e apagar mensagem ignora o erro do banco; "Conversa limpa" pode aparecer sem ter apagado (`src/components/lux/AIAgentView.tsx:187`).
- RLS Discovery: quando a consulta falha, a tela segue afirmando quantas faltam (`src/components/lux/settings/RLSDiscoveryView.tsx:309`).
- Sinais de intenção e Resultados de raspagem: os totais contam só o que já foi carregado (`src/components/lux/IntentSignalsView.tsx:317`, `src/components/lux/ScrapeResultsView.tsx:88`).

### 8.3 Comportamento suspeito (lido no código, não reproduzido)

- Data um dia antes no fuso do Brasil em Pipeline e Metas (`src/components/lux/deals/DealCard.tsx:101`, `src/components/lux/analytics/GoalsTab.tsx:71`).
- IPC: "Descartar" esvazia a lista em vez de voltar ao que estava salvo (`src/components/lux/ICPConfigView.tsx:149`); "Salvo" aparece antes da resposta (`src/components/lux/ICPConfigView.tsx:144`).
- Pipeline: "Adicionar negócio" de uma coluna não leva aquela etapa (`src/components/lux/deals/AddDealDialog.tsx:21`).
- Oráculo: a nova tentativa grava estados que a regra do banco não aceita, e o filtro usa estados que não existem (`src/components/lux/lusha/SessionsPanel.tsx:103`, `src/components/lux/lusha/SessionsPanel.tsx:46`).
- Oráculo: limpar histórico ignora qualquer erro (`src/components/lux/LushaIntelligenceView.tsx:245`).
- NPS: não há como retomar uma pesquisa pausada (`src/components/lux/analytics/SatisfactionTab.tsx:210`).
- Monitoramento: filtro não volta para a página 1 (`src/pages/Monitoring.tsx:119`); "Reprocessar lote" ignora a causa filtrada (`src/components/lux/monitoring/DlqTriageView.tsx:47`).
- Configurações: falha ao carregar o perfil pode deixar o nome em branco e ele ser salvo por cima (`src/components/lux/SettingsView.tsx:105`).
- Notificações: marcar como lida ignora erro do banco (`src/components/lux/NotificationsPanel.tsx:151`).
- Cabeçalho: a sombra ao rolar nunca aparece, porque escuta o elemento errado (`src/components/lux/layout/Header.tsx:67`). Este foi confirmado: a classe não muda depois de rolar 600 px.

---

## 9. Não verificado

- **Dado real.** Todas as medidas de telas internas usam dados simulados. Não havia credencial de teste e nenhum dado de produção foi lido.
- **Aparelhos reais.** As larguras foram emuladas em Chromium; iPhone, Android, Safari e Firefox não foram testados. O zoom do iOS em campo menor que 16 px é comportamento conhecido, não reproduzido aqui.
- **Leitor de tela.** Nomes e rótulos foram conferidos no código e na árvore da página, não com um leitor.
- **Estados não capturados:** cartão de workflow aberto, rastreio de campanha em 375 px, gaveta de execução do Monitoramento, criação de raspagem do início ao fim, resultado do Simulador, Recuperação & DR e Latência Motor com dados. As abas Rate Limits e Reaper não abrem (seção 8.1).
- **Convite e Autorizar aplicativo:** sem convite válido nem sessão, as duas abrem a tela de entrada; o conteúdo próprio foi lido no código.
- **Mapa:** os ladrilhos não carregaram na captura; fundo e pinos foram avaliados pelo código.
- **Uso real por perfil:** as tarefas frequentes vêm de menu, permissões e código; não há medição de uso.
- **Contagens por dicionário** (sem acento, em inglês, maiúsculas) incluem falsos positivos.
- Etapas com a marca **NÃO VERIFICADO VISUALMENTE** foram achadas só no código.


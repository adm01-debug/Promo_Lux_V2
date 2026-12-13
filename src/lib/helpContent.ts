/**
 * Conteudo da Central de Ajuda (`/ajuda`).
 *
 * Cada artigo descreve um recurso que existe de fato no produto — o texto e
 * escrito a partir do comportamento medido no codigo, nao de promessa de
 * roadmap. Ao adicionar um recurso, acrescente o artigo aqui; ao remover,
 * remova o artigo (o teste garante que nenhum artigo fica orfao de passos).
 */

export type HelpCategoryId =
  | "primeiros-passos"
  | "prospeccao"
  | "automacao"
  | "vendas"
  | "dados-lgpd"
  | "api"
  | "conta";

export interface HelpCategory {
  id: HelpCategoryId;
  label: string;
  resumo: string;
}

export interface HelpArticle {
  id: string;
  titulo: string;
  categoria: HelpCategoryId;
  resumo: string;
  passos: string[];
}

export const HELP_CATEGORIES: readonly HelpCategory[] = [
  {
    id: "primeiros-passos",
    label: "Primeiros passos",
    resumo: "Workspace, convites e permissoes.",
  },
  {
    id: "prospeccao",
    label: "Prospeccao",
    resumo: "Encontrar empresas, enriquecer dados e importar listas.",
  },
  {
    id: "automacao",
    label: "Automacao",
    resumo: "Workflows, campanhas de e-mail e supressao.",
  },
  {
    id: "vendas",
    label: "Vendas",
    resumo: "Pipeline, tarefas e proximas acoes.",
  },
  {
    id: "dados-lgpd",
    label: "Dados e LGPD",
    resumo: "Titulares, retencao, exclusao e exportacao.",
  },
  {
    id: "api",
    label: "API e integracoes",
    resumo: "API publica, chaves, webhooks e OpenAPI.",
  },
  {
    id: "conta",
    label: "Conta e suporte",
    resumo: "Acesso, sessoes, MFA e contato humano.",
  },
] as const;

export const HELP_ARTICLES: readonly HelpArticle[] = [
  {
    id: "criar-workspace",
    titulo: "Criar um workspace e convidar o time",
    categoria: "primeiros-passos",
    resumo: "Toda a base de empresas, negocios e campanhas fica isolada por organizacao.",
    passos: [
      "Abra Workspaces e crie a organizacao da sua empresa.",
      "Gere um convite: o sistema monta um link /invite/<token> com validade e possibilidade de revogacao.",
      "Quem recebe aceita o convite e passa a ver apenas os dados daquela organizacao.",
      "Ao enviar o convite por e-mail, o token e validado no envio (revogado, ja aceito ou expirado sao recusados).",
    ],
  },
  {
    id: "papeis-e-permissoes",
    titulo: "Papeis: admin, SDR e viewer",
    categoria: "primeiros-passos",
    resumo: "O acesso e concedido por papel dentro da organizacao, nao por usuario global.",
    passos: [
      "Admin configura a organizacao, integracoes, chaves de API e membros.",
      "SDR opera o dia a dia: empresas, negocios, tarefas e campanhas.",
      "Viewer acompanha dashboards e relatorios sem alterar registros.",
      "Permissoes finas por recurso ficam em Configuracoes, na matriz de papeis.",
    ],
  },
  {
    id: "raspar-google-maps",
    titulo: "Encontrar empresas no Google Maps",
    categoria: "prospeccao",
    resumo: "A raspagem traz nome, endereco, telefone e site a partir de um termo e uma regiao.",
    passos: [
      "Abra Google Maps e informe o termo de busca (por exemplo, graficas em Sao Paulo).",
      "Escolha a profundidade da coleta e inicie.",
      "Acompanhe o andamento em Resultados Raspagem; os registros entram na fila com controle de tentativas.",
      "Selecione as empresas que interessam e importe para a base.",
    ],
  },
  {
    id: "enriquecer-cnpj",
    titulo: "Enriquecer empresa com dados de CNPJ",
    categoria: "prospeccao",
    resumo: "O enriquecimento completa razao social, CNAE, situacao cadastral e endereco.",
    passos: [
      "Na ficha da empresa, informe o CNPJ e solicite o enriquecimento.",
      "O resultado grava CNAE e texto da atividade, usados nos filtros de segmento.",
      "Confira a origem do dado na aba de sinais antes de usar em campanha.",
    ],
  },
  {
    id: "importar-lista",
    titulo: "Importar uma lista pronta de empresas ou contatos",
    categoria: "prospeccao",
    resumo: "Listas em CSV entram com deduplicacao por documento e por e-mail.",
    passos: [
      "Prepare o CSV com as colunas de identificacao (CNPJ ou e-mail sao as chaves de deduplicacao).",
      "Importe em Empresas ou Stakeholders e confira o resumo de aceitos e ignorados.",
      "Registros que colidem com a base existente sao atualizados, nao duplicados.",
    ],
  },
  {
    id: "oraculo-lusha",
    titulo: "Buscar contatos com o Oraculo",
    categoria: "prospeccao",
    resumo: "O Oraculo localiza decisores e devolve cargo, e-mail e telefone quando disponiveis no provedor.",
    passos: [
      "Abra Oraculo e informe empresa e dominio.",
      "Revise os contatos sugeridos e importe os que fizerem sentido.",
      "Contatos importados ficam vinculados a empresa como stakeholders.",
    ],
  },
  {
    id: "criar-workflow",
    titulo: "Montar um workflow de automacao",
    categoria: "automacao",
    resumo: "O motor executa passos de raspagem, enriquecimento, condicao, filtro, espera e envio.",
    passos: [
      "Abra Workflows e crie um novo fluxo.",
      "Adicione os passos na ordem desejada; o passo de espera pausa o fluxo pelo tempo configurado.",
      "Salve e ative: a execucao agendada roda a cada 30 minutos e tambem pode ser disparada manualmente.",
      "Acompanhe cada execucao em Automacoes (Tempo Real), com status por passo e motivo de erro.",
    ],
  },
  {
    id: "campanha-email",
    titulo: "Criar uma campanha de e-mail",
    categoria: "automacao",
    resumo: "Campanhas usam suas contas conectadas e respeitam a lista de supressao.",
    passos: [
      "Conecte a conta de envio em Integracoes.",
      "Em Campanhas, escolha o publico, o template e a sequencia (envio, espera e novo envio).",
      "Personalize por destinatario com as variaveis de template (nome, empresa, cargo, cidade).",
      "Revise o resumo de destinatarios antes de disparar; quem pediu descadastro fica fora automaticamente.",
    ],
  },
  {
    id: "supressao-descadastro",
    titulo: "Descadastro e lista de supressao",
    categoria: "automacao",
    resumo: "Quem pede para sair nunca mais recebe campanha, mesmo que apareca em outra lista.",
    passos: [
      "Cada e-mail enviado carrega um link de descadastro assinado, valido por 180 dias.",
      "Ao clicar, o contato entra em Lista de Supressao automaticamente.",
      "A supressao e checada no envio e tambem na qualidade de origem dos dados.",
      "Para incluir alguem manualmente, use Lista de Supressao e registre o motivo.",
    ],
  },
  {
    id: "pipeline-deals",
    titulo: "Operar o pipeline de negocios",
    categoria: "vendas",
    resumo: "Negocios andam por etapas e registram motivo de perda quando fecham sem venda.",
    passos: [
      "Abra Pipeline e arraste o negocio entre as etapas.",
      "Ao marcar como perdido, escolha o motivo: ele alimenta os relatorios de perda.",
      "O fechamento grava a data automaticamente, usada nos indicadores de ciclo.",
      "As proximas acoes do dia aparecem no topo do funil.",
    ],
  },
  {
    id: "tarefas-e-lembretes",
    titulo: "Tarefas, recorrencia e lembretes",
    categoria: "vendas",
    resumo: "Tarefas podem ter responsavel, recorrencia e lembrete enviado pelo servidor.",
    passos: [
      "Na ficha do negocio, crie a tarefa com responsavel e prazo.",
      "Se a tarefa se repete, configure a recorrencia.",
      "O lembrete e disparado por rotina no servidor, sem depender da aba aberta.",
      "Tarefas com data tambem podem ser exportadas para o calendario (.ics).",
    ],
  },
  {
    id: "timeline-360",
    titulo: "Ver o historico completo da empresa",
    categoria: "vendas",
    resumo: "A aba de timeline junta negocios, atividades, sinais e campanhas em uma linha do tempo.",
    passos: [
      "Abra a ficha da empresa e va para a aba de timeline.",
      "Cada entrada mostra o tipo (negocio, atividade, sinal, campanha) e a data.",
      "Use os filtros de tipo para isolar o que interessa.",
    ],
  },
  {
    id: "titular-lgpd",
    titulo: "Atender um pedido de titular (LGPD)",
    categoria: "dados-lgpd",
    resumo: "Pedidos de acesso, correcao, portabilidade e eliminacao entram em um fluxo com prazo.",
    passos: [
      "Registre a solicitacao com a base legal aplicavel.",
      "Exporte os dados do titular para atender acesso ou portabilidade.",
      "Para eliminacao, a rotina remove os dados pessoais e mantem apenas o necessario por obrigacao legal.",
      "O andamento fica registrado em auditoria.",
    ],
  },
  {
    id: "excluir-conta",
    titulo: "Pedir a exclusao da conta",
    categoria: "dados-lgpd",
    resumo: "A exclusao passa por confirmacao e apaga os dados pessoais do titular.",
    passos: [
      "Abra Configuracoes e localize a secao de privacidade.",
      "Registre o pedido de exclusao; ele entra na fila de solicitacoes.",
      "A execucao apaga os dados pessoais e preserva registros fiscais exigidos por lei.",
    ],
  },
  {
    id: "auditoria",
    titulo: "Consultar a auditoria do sistema",
    categoria: "dados-lgpd",
    resumo: "Alteracoes em tabelas criticas ficam registradas com autor, antes e depois.",
    passos: [
      "Abra Configuracoes e va para auditoria.",
      "Filtre por tabela, autor e periodo.",
      "Exporte o recorte para atender auditoria interna ou cliente.",
      "O historico e mantido por 5 anos e depois passa por expurgo automatico.",
    ],
  },
  {
    id: "api-publica",
    titulo: "Usar a API publica",
    categoria: "api",
    resumo: "A API expoe empresas, negocios, stakeholders e eventos com chave por organizacao.",
    passos: [
      "Crie uma chave em API & Webhooks; a chave e vinculada a organizacao.",
      "Chame os endpoints com o cabecalho de autorizacao da chave.",
      "Cada chave tem limite de requisicoes por minuto; ao estourar, a resposta vem com o codigo de limite.",
      "A especificacao OpenAPI completa fica em /functions/v1/public-api/openapi.json.",
    ],
  },
  {
    id: "webhooks-saida",
    titulo: "Receber eventos por webhook",
    categoria: "api",
    resumo: "Eventos de mudanca sao entregues com tentativa novamente e fila de falhas.",
    passos: [
      "Cadastre o endpoint em API & Webhooks e escolha os eventos.",
      "A entrega acontece em ate um minuto e falhas entram em nova tentativa automatica.",
      "Depois do limite de tentativas o evento vai para a fila de falhas, onde pode ser reenviado.",
      "Use a assinatura do payload para confirmar que a chamada veio da plataforma.",
    ],
  },
  {
    id: "mfa-sessoes",
    titulo: "Proteger o acesso com MFA e revisar sessoes",
    categoria: "conta",
    resumo: "MFA pode ser exigido por organizacao; sessoes ativas podem ser encerradas a distancia.",
    passos: [
      "Em Configuracoes, ative o segundo fator e guarde os codigos de recuperacao.",
      "Admins podem exigir MFA para todos os membros da organizacao.",
      "Revise as sessoes ativas e encerre as que nao reconhecer.",
      "Se houver bloqueio por faixa de IP, o admin ajusta a lista de IPs permitidos.",
    ],
  },
  {
    id: "recuperar-senha",
    titulo: "Recuperar o acesso a conta",
    categoria: "conta",
    resumo: "A redefinicao de senha acontece por link enviado ao e-mail cadastrado.",
    passos: [
      "Na tela de login, use Esqueci minha senha.",
      "Abra o link recebido por e-mail e defina a nova senha.",
      "Se a conta usa MFA, tenha o aplicativo autenticador em maos.",
    ],
  },
  {
    id: "falar-com-suporte",
    titulo: "Falar com o suporte",
    categoria: "conta",
    resumo: "O canal de suporte e um e-mail monitorado pelo time responsavel pela plataforma.",
    passos: [
      "Descreva o que voce tentou fazer, o que esperava e o que aconteceu.",
      "Se possivel, informe a tela e o horario aproximado do problema.",
      "Envie para o e-mail de suporte exibido no rodape desta pagina.",
    ],
  },
] as const;

/** Remove acentos e normaliza caixa para a busca. */
export function normalizarTermo(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra artigos por termo livre (titulo, resumo, passos e categoria).
 * Termo vazio devolve todos os artigos na ordem original.
 */
export function buscarArtigos(
  termo: string,
  categoria: HelpCategoryId | null = null,
  artigos: readonly HelpArticle[] = HELP_ARTICLES,
): HelpArticle[] {
  const alvo = normalizarTermo(termo);
  const rotuloCategoria = new Map(HELP_CATEGORIES.map((c) => [c.id, c.label]));
  return artigos.filter((artigo) => {
    if (categoria && artigo.categoria !== categoria) return false;
    if (!alvo) return true;
    const texto = normalizarTermo(
      [
        artigo.titulo,
        artigo.resumo,
        artigo.id,
        rotuloCategoria.get(artigo.categoria) ?? "",
        ...artigo.passos,
      ].join(" "),
    );
    return texto.includes(alvo);
  });
}

/** Categorias que possuem pelo menos um artigo. */
export function categoriasComArtigos(
  artigos: readonly HelpArticle[] = HELP_ARTICLES,
): HelpCategory[] {
  const usadas = new Set(artigos.map((a) => a.categoria));
  return HELP_CATEGORIES.filter((c) => usadas.has(c.id));
}
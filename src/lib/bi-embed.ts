/**
 * BI embutido (gap F8): helpers da rota `/embed/bi`.
 *
 * O token viaja na query string do iframe e o relatorio tambem, para o cliente
 * poder montar o snippet sem precisar de codigo. Toda a regra fica aqui e na
 * edge `bi-embed`; a pagina so renderiza. Funcoes puras justamente para testar
 * sem DOM e sem rede.
 */

export const RELATORIOS_BI = [
  "summary",
  "funnel",
  "sectors",
  "sources",
  "campaigns",
  "scrapes",
  "workflows",
] as const;

export type RelatorioBI = (typeof RELATORIOS_BI)[number];

export const RELATORIO_PADRAO: RelatorioBI = "summary";

export interface ParametrosBI {
  token: string | null;
  relatorio: RelatorioBI;
}

/**
 * Le `?t=` e `?r=` da query. Token curto demais e tratado como ausente (a edge
 * devolveria 401 igual, mas a tela mostra "link incompleto" antes de chamar).
 * `r` desconhecido cai no relatorio padrao em vez de quebrar o embed.
 */
export function lerParametrosBI(search: string): ParametrosBI {
  const params = new URLSearchParams(
    search.startsWith("?") ? search : `?${search}`,
  );
  const bruto = params.get("t");
  const token = bruto && bruto.trim().length >= 20 ? bruto.trim() : null;
  const relatorioBruto = params.get("r") ?? "";
  const relatorio = (RELATORIOS_BI as readonly string[]).includes(
    relatorioBruto,
  )
    ? (relatorioBruto as RelatorioBI)
    : RELATORIO_PADRAO;
  return { token, relatorio };
}

/** Origem canonica do app quando `VITE_APP_URL` nao foi definida. */
const ORIGEM_PADRAO = "https://promo-lux-v2.vercel.app";

/** Snippet pronto para o cliente colar no site dele. */
export function snippetIframe(
  origem: string,
  token: string,
  relatorio: RelatorioBI = RELATORIO_PADRAO,
): string {
  const base = origem.replace(/\/+$/, "") || ORIGEM_PADRAO;
  const query =
    relatorio === RELATORIO_PADRAO
      ? `?t=${token}`
      : `?t=${token}&r=${relatorio}`;
  return (
    `<iframe src="${base}/embed/bi${query}" width="100%" height="640" ` +
    `style="border:1px solid #e5e7eb;border-radius:12px" ` +
    `title="Promo LUX - painel" loading="lazy" referrerpolicy="no-referrer"></iframe>`
  );
}

/** Resposta da edge `bi-embed` no formato que a tela consome. */
export interface RespostaBI {
  relatorio?: string;
  dados?: Record<string, unknown> | null;
  error?: string;
  detail?: string;
  aceitos?: string[];
}

/** Mensagem humana para cada erro da edge — o embed e entregue ao cliente, sem jargao. */
export function mensagemDeErroBI(
  status: number | null,
  corpo: RespostaBI | null,
): string {
  const erro = corpo?.error;
  if (erro === "token_invalido")
    return "Link invalido ou revogado. Peca um link novo ao time Promo.";
  if (erro === "relatorio_nao_autorizado")
    return "Este painel nao esta liberado para o link informado.";
  if (erro === "relatorio_indisponivel")
    return "Os dados estao indisponiveis agora. Tente de novo em alguns minutos.";
  if (erro === "token_indisponivel")
    return "Nao foi possivel validar o link agora. Tente de novo em instantes.";
  if (status === 401)
    return "Link invalido ou revogado. Peca um link novo ao time Promo.";
  if (status === 403)
    return "Este painel nao esta liberado para o link informado.";
  return "Nao foi possivel carregar o painel. Tente atualizar a pagina.";
}

export interface KpiBI {
  rotulo: string;
  valor: string;
  detalhe?: string;
}

function inteiro(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor)
    ? Math.round(valor)
    : 0;
}

function percentual(valor: unknown): string {
  const n = typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
  return `${Math.round(n * 10) / 10}%`;
}

function objeto(valor: unknown): Record<string, unknown> | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

/** KPIs do relatorio `summary` para o cabecalho do embed. */
export function kpisDoResumo(
  dados: Record<string, unknown> | null | undefined,
): KpiBI[] {
  const empresas = objeto(dados?.empresas);
  const workflows = objeto(dados?.workflows);
  const campanhas = objeto(dados?.campanhas);
  const raspagens = objeto(dados?.raspagens);
  if (!empresas && !workflows && !campanhas && !raspagens) return [];
  return [
    {
      rotulo: "Empresas",
      valor: String(inteiro(empresas?.total)),
      detalhe: `${inteiro(empresas?.enriquecidas)} enriquecidas`,
    },
    {
      rotulo: "IPC medio",
      valor: String(inteiro(empresas?.ipc_medio)),
      detalhe: `${inteiro(empresas?.sem_setor)} sem setor`,
    },
    {
      rotulo: "Leads qualificados",
      valor: String(inteiro(workflows?.leads_qualificados)),
      detalhe: `${percentual(workflows?.taxa_qualificacao)} de ${inteiro(workflows?.leads_processados)}`,
    },
    {
      rotulo: "Reunioes",
      valor: String(inteiro(campanhas?.reunioes)),
      detalhe: `${inteiro(campanhas?.prospects)} prospects em ${inteiro(campanhas?.total)} campanhas`,
    },
  ];
}

export interface BarraBI {
  rotulo: string;
  valor: number;
  detalhe?: string;
}

/**
 * Transforma o relatorio em barras. Cada relatorio tem sua chave de agrupamento
 * (`sector`, `source`, `status`, `name`), e o valor e sempre o primeiro numero
 * que faz sentido para ele — o mesmo criterio do relatorio na API.
 */
export function barrasDoRelatorio(
  relatorio: RelatorioBI,
  dados: Record<string, unknown> | null | undefined,
): BarraBI[] {
  if (relatorio === "summary" || !dados) return [];
  if (relatorio === "funnel") {
    const etapas = objeto(dados.etapas);
    if (!etapas) return [];
    const taxas = objeto(dados.taxas);
    return [
      { rotulo: "Prospects", valor: inteiro(etapas.prospects) },
      {
        rotulo: "Enviados",
        valor: inteiro(etapas.enviados),
        detalhe: percentual(taxas?.envio),
      },
      {
        rotulo: "Abertos",
        valor: inteiro(etapas.abertos),
        detalhe: percentual(taxas?.abertura),
      },
      {
        rotulo: "Respondidos",
        valor: inteiro(etapas.respondidos),
        detalhe: percentual(taxas?.resposta),
      },
      {
        rotulo: "Reunioes",
        valor: inteiro(etapas.reunioes),
        detalhe: percentual(taxas?.reuniao),
      },
    ];
  }

  const itens = Array.isArray(dados.itens)
    ? (dados.itens as Record<string, unknown>[])
    : [];
  const chave =
    relatorio === "sectors"
      ? "sector"
      : relatorio === "sources"
        ? "source"
        : relatorio === "campaigns"
          ? "name"
          : "status";
  const medida =
    relatorio === "sectors" || relatorio === "sources"
      ? "empresas"
      : relatorio === "campaigns"
        ? "prospects"
        : relatorio === "scrapes"
          ? "jobs"
          : "leads_processados";
  return itens.slice(0, 12).map((item) => ({
    rotulo:
      typeof item[chave] === "string" ? (item[chave] as string) : "(sem nome)",
    valor: inteiro(item[medida]),
  }));
}

/** Titulo humano de cada relatorio, usado no cabecalho do embed. */
export const TITULOS_BI: Record<RelatorioBI, string> = {
  summary: "Visao geral",
  funnel: "Funil de campanhas",
  sectors: "Empresas por setor",
  sources: "Origem das empresas",
  campaigns: "Desempenho por campanha",
  scrapes: "Raspagens por status",
  workflows: "Workflows por status",
};

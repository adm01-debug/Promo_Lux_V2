import {
  getCity,
  getScoreRange,
  type FacetItem,
  type ScoreRange,
} from "@/components/lux/company-filters-utils";

/** Um valor e quantas empresas têm esse valor. */
export interface ContagemDeValor {
  valor: string;
  total: number;
}

/**
 * A-106 — contagens exatas do painel de filtros, como a RPC
 * `company_facet_counts` devolve. Antes a tela contava no navegador uma amostra
 * de 5.000 empresas e os números ao lado de cada filtro ficavam errados acima
 * disso.
 */
export interface ContagensDeEmpresas {
  total: number;
  enriquecidas: number;
  /**
   * E101: quantas empresas do recorte nao tem CNPJ de 14 digitos. E o tamanho
   * da lista de trabalho de quem preenche cadastro, e o que explica por que
   * uma empresa nao entra no rodizio de carteira.
   */
  semCnpj?: number;
  setores: ContagemDeValor[];
  cidades: ContagemDeValor[];
  fontes: ContagemDeValor[];
  estagios: ContagemDeValor[];
  faixas: Record<ScoreRange | string, number>;
}

/** Linha mínima que o modo demonstração tem em memória. */
export interface LinhaDeEmpresa {
  /** E101: nulo ou vazio conta como "sem CNPJ". */
  cnpj?: string | null;
  sector: string;
  location: string;
  source: string;
  enriched: boolean;
  ipcScore: number;
  lifecycleStage?: string | null;
}

/**
 * E101: a regra de "tem CNPJ" e a mesma da rotina de reenfileiramento — 14
 * digitos. `12.345.678/0001-95` conta como CNPJ; `123` nao conta.
 */
export const soDigitos = (valor: string | null | undefined): string =>
  (valor ?? "").replace(/\D/g, "");

export const temCnpjValido = (valor: string | null | undefined): boolean =>
  soDigitos(valor).length === 14;

const lista = (bruto: unknown): ContagemDeValor[] =>
  Array.isArray(bruto)
    ? bruto
        .map((item) => {
          const { valor, total } = (item ?? {}) as {
            valor?: unknown;
            total?: unknown;
          };
          return { valor: String(valor ?? "—"), total: Number(total ?? 0) };
        })
        .filter((c) => Number.isFinite(c.total))
    : [];

/** Converte o jsonb da RPC no formato que os painéis consomem. */
export const lerContagens = (bruto: unknown): ContagensDeEmpresas => {
  const obj = (bruto ?? {}) as Record<string, unknown>;
  const faixasBrutas = (obj.faixas ?? {}) as Record<string, unknown>;
  const faixas: Record<string, number> = {};
  for (const [chave, valor] of Object.entries(faixasBrutas)) {
    faixas[chave] = Number(valor ?? 0);
  }
  return {
    total: Number(obj.total ?? 0),
    enriquecidas: Number(obj.enriquecidas ?? 0),
    // Ausente enquanto a RPC antiga (sem a chave) estiver em producao: fica
    // indefinido, e a tela cai na contagem das linhas em vez de mostrar 0.
    semCnpj: obj.semCnpj == null ? undefined : Number(obj.semCnpj),
    setores: lista(obj.setores),
    cidades: lista(obj.cidades),
    fontes: lista(obj.fontes),
    estagios: lista(obj.estagios),
    faixas,
  };
};

const contar = (
  linhas: LinhaDeEmpresa[],
  chave: (l: LinhaDeEmpresa) => string,
): ContagemDeValor[] => {
  const mapa = new Map<string, number>();
  for (const linha of linhas) {
    const valor = chave(linha);
    mapa.set(valor, (mapa.get(valor) ?? 0) + 1);
  }
  return Array.from(mapa.entries())
    .map(([valor, total]) => ({ valor, total }))
    .sort((a, b) => b.total - a.total || a.valor.localeCompare(b.valor));
};

/**
 * Mesmas contagens a partir de linhas em memória — usado no modo demonstração,
 * que não tem banco. Os dois caminhos passam pelo mesmo formato para a tela não
 * ter dois jeitos de contar.
 */
export const contagensDeLinhas = (
  linhas: LinhaDeEmpresa[],
): ContagensDeEmpresas => ({
  total: linhas.length,
  enriquecidas: linhas.filter((l) => l.enriched).length,
  semCnpj: linhas.filter((l) => !soDigitos(l.cnpj)).length,
  setores: contar(linhas, (l) => l.sector || "—"),
  cidades: contar(linhas, (l) => getCity(l.location || "") || "—"),
  fontes: contar(linhas, (l) => l.source || "manual"),
  estagios: contar(linhas, (l) => l.lifecycleStage ?? "lead"),
  faixas: {
    "90+": linhas.filter((l) => getScoreRange(l.ipcScore) === "90+").length,
    "75-89": linhas.filter((l) => getScoreRange(l.ipcScore) === "75-89").length,
    "60-74": linhas.filter((l) => getScoreRange(l.ipcScore) === "60-74").length,
    "<60": linhas.filter((l) => getScoreRange(l.ipcScore) === "<60").length,
  },
});

/** Contagem por valor no formato dos painéis (`FacetItem`). */
export const comoFacetas = (contagens: ContagemDeValor[]): FacetItem[] =>
  contagens.map((c) => ({ value: c.valor, label: c.valor, count: c.total }));

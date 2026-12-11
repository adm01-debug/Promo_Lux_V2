// Agrupamento do feed de sinais por empresa (F8 de
// `docs/auditoria-planejado/01-funcionalidades-frontend.md`). O feed era uma
// lista plana: a mesma empresa aparecia repetida em cada sinal, e nao dava para
// ver "esta conta tem 4 sinais, dois deles fortes". Aqui os sinais sao reunidos
// por empresa, com o total, a contagem por forca e a data do sinal mais recente.

export interface SinalAgrupavel {
  id: string;
  company_name: string;
  strength: string;
  created_at: string;
}

export interface GrupoDeSinais<T extends SinalAgrupavel> {
  empresa: string;
  sinais: T[];
  total: number;
  fortes: number;
  medias: number;
  fracos: number;
  /** Data ISO do sinal mais recente do grupo; usa a string original. */
  ultimoEm: string;
  /** Mais alto entre os sinais do grupo, para ordenar e colorir. */
  forca: "high" | "medium" | "low";
  /** Tipos distintos encontrados, na ordem em que apareceram. */
  tipos: string[];
}

const PESO: Record<string, number> = { high: 3, medium: 2, low: 1 };

const normalizar = (nome: string | null | undefined): string => {
  const limpo = (nome ?? "").replace(/\s+/g, " ").trim();
  return limpo || "Empresa sem nome";
};

/**
 * Reune os sinais por empresa. Aceita o campo `type` opcionalmente para
 * preencher `tipos`; empresas com o mesmo nome em caixas diferentes caem no
 * mesmo grupo.
 */
export const agruparPorEmpresa = <T extends SinalAgrupavel>(sinais: T[]): GrupoDeSinais<T>[] => {
  const mapa = new Map<string, GrupoDeSinais<T> & { tiposVistos: Set<string> }>();

  for (const s of sinais) {
    const empresa = normalizar(s.company_name);
    const chave = empresa.toLocaleLowerCase("pt-BR");
    let grupo = mapa.get(chave);
    if (!grupo) {
      grupo = {
        empresa,
        sinais: [],
        total: 0,
        fortes: 0,
        medias: 0,
        fracos: 0,
        ultimoEm: s.created_at,
        forca: "low",
        tipos: [],
        tiposVistos: new Set<string>(),
      };
      mapa.set(chave, grupo);
    }
    grupo.sinais.push(s);
    grupo.total += 1;
    if (s.strength === "high") grupo.fortes += 1;
    else if (s.strength === "medium") grupo.medias += 1;
    else grupo.fracos += 1;

    if (PESO[s.strength] > PESO[grupo.forca]) grupo.forca = s.strength as "high" | "medium" | "low";
    if (Date.parse(s.created_at) > Date.parse(grupo.ultimoEm)) grupo.ultimoEm = s.created_at;

    const tipo = (s as unknown as { type?: string }).type;
    if (tipo && !grupo.tiposVistos.has(tipo)) {
      grupo.tiposVistos.add(tipo);
      grupo.tipos.push(tipo);
    }
  }

  return Array.from(mapa.values())
    .map(({ tiposVistos: _ignorado, ...grupo }) => {
      grupo.sinais.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      return grupo;
    })
    .sort((a, b) => {
      if (b.fortes !== a.fortes) return b.fortes - a.fortes;
      if (b.total !== a.total) return b.total - a.total;
      return Date.parse(b.ultimoEm) - Date.parse(a.ultimoEm);
    });
};

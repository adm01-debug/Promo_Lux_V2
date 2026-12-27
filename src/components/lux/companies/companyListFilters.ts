import type { CompanyFiltersState } from "@/components/lux/CompanyFilters";

/** Coluna de ordenação no servidor para cada opção da tela. */
export const COLUNA_ORDENACAO: Record<"score" | "name" | "sector", string> = {
  score: "ipc_score",
  name: "name",
  sector: "sector",
};

/**
 * Escapa um valor para dentro de `.or(...)` do PostgREST, onde vírgula e
 * parêntese são separadores: o valor vai entre aspas duplas, com aspas e
 * barras internas escapadas.
 */
const valorOr = (valor: string) =>
  `"${valor.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/**
 * Filtro `.or(...)` de "contém o texto" para as colunas dadas. Exportado
 * porque a paleta de comandos (A-090) busca no servidor pelas mesmas regras
 * de escape — antes ela filtrava em memória um lote fixo de 100 linhas.
 */
export function filtroOuPorTexto(colunas: string[], termo: string): string {
  const alvo = valorOr(`%${termo.trim()}%`);
  return colunas.map((coluna) => `${coluna}.ilike.${alvo}`).join(",");
}

/**
 * Separa os valores escolhidos numa faceta entre valores reais e o rótulo de
 * "sem valor" (`—`), que a tela usa quando a coluna é nula.
 */
const separaVazio = (valores: string[]) => {
  const reais = valores.filter((v) => typeof v === "string" && v !== "—" && v !== "");
  return { reais, temVazio: reais.length !== valores.length };
};

/** Superfície mínima do query builder usada pelo tradutor de filtros. */
interface CadeiaFiltro {
  or(filtro: string): CadeiaFiltro;
  in(coluna: string, valores: string[]): CadeiaFiltro;
  is(coluna: string, valor: null): CadeiaFiltro;
  eq(coluna: string, valor: unknown): CadeiaFiltro;
}

/**
 * Traduz o estado dos filtros da tela para filtros do servidor.
 *
 * É a metade crítica da paginação no servidor (etapa 233): se um filtro ficar
 * só no navegador, a página 2 passa a filtrar apenas o que veio na página 2.
 *
 * Limite conhecido: o filtro de cidade compara o trecho antes da primeira
 * vírgula de `location` (`getCity`), e o PostgREST não tem `split_part`. As
 * alternativas cobrem "Cidade", "Cidade, UF" e "Cidade , UF"; um registro com
 * espaço ANTES do nome da cidade fica fora.
 */
export function aplicaFiltrosServidor<Q>(
  query: Q,
  filtros: CompanyFiltersState,
  busca: string,
): Q {
  let q = query as unknown as CadeiaFiltro;

  const termo = busca.trim();
  if (termo) {
    q = q.or(filtroOuPorTexto(["name", "sector", "location", "email"], termo));
  }

  const setores = separaVazio(Array.from(filtros.selectedSectors));
  if (setores.reais.length > 0 && !setores.temVazio) {
    q = q.in("sector", setores.reais);
  } else if (setores.temVazio && setores.reais.length === 0) {
    q = q.is("sector", null);
  } else if (setores.temVazio) {
    q = q.or(`sector.in.(${setores.reais.map(valorOr).join(",")}),sector.is.null`);
  }

  const fontes = separaVazio(Array.from(filtros.selectedSources));
  if (fontes.reais.length > 0 && !fontes.temVazio) {
    q = q.in("source", fontes.reais);
  } else if (fontes.temVazio && fontes.reais.length === 0) {
    q = q.is("source", null);
  } else if (fontes.temVazio) {
    q = q.or(`source.in.(${fontes.reais.map(valorOr).join(",")}),source.is.null`);
  }

  const cidades = separaVazio(Array.from(filtros.selectedLocations));
  if (cidades.reais.length > 0 || cidades.temVazio) {
    const alternativas: string[] = [];
    for (const cidade of cidades.reais) {
      alternativas.push(`location.eq.${valorOr(cidade)}`);
      alternativas.push(`location.ilike.${valorOr(`${cidade},%`)}`);
      alternativas.push(`location.ilike.${valorOr(`${cidade} ,%`)}`);
    }
    if (cidades.temVazio) alternativas.push("location.is.null");
    q = q.or(alternativas.join(","));
  }
  // Item 52 (reverificacao 2026-12-05): somente favoritos. `starred` nulo
  // (empresa antiga) nunca conta como favorito.
  if (filtros.onlyFavorites) {
    q = q.eq("starred", true);
  }

  // E101 / G02-D8: empresa sem CNPJ. `cnpj` vazia e a string "" contam igual,
  // porque o preenchimento antigo gravava string vazia em vez de nulo.
  if (filtros.onlyMissingCnpj) {
    q = q.or("cnpj.is.null,cnpj.eq.");
  }


  // E101: empresas sem CNPJ de 14 digitos. O PostgREST nao tem regex de
  // digitos, entao o filtro e por tamanho do texto bruto mais os formatos
  // comuns com pontuacao (14 digitos crus, 18 com mascara, 18 com espacos).
  // Empresa sem CNPJ gravado (`null`) entra sempre. Falso negativo aqui e
  // aceitavel - a lista e de trabalho, e a ficha mostra o valor real; falso
  // positivo nao acontece, porque todo formato abaixo tem 14 digitos.
  if (filtros.onlyMissingCnpj) {
    q = q.or(
      [
        "cnpj.is.null",
        "cnpj.eq.",
        "cnpj.like.________",           // 8 (curto)
        "cnpj.like.___________",        // 11 (CPF)
        "cnpj.like.____________",       // 12
        "cnpj.like._____________",      // 13
        "cnpj.like._______________",    // 15
        "cnpj.like.________________",   // 16
        "cnpj.like._________________",  // 17
        "cnpj.like.___________________",// 19
      ].join(","),
    );
  }

  // Situação: as duas marcadas (ou nenhuma) equivalem a não filtrar.
  if (filtros.selectedStatus.size === 1) {
    q = filtros.selectedStatus.has("enriched")
      ? q.eq("enriched", true)
      : q.or("enriched.is.false,enriched.is.null");
  }

  const faixas = Array.from(filtros.selectedScores).filter((f) => f !== "all");
  if (faixas.length > 0) {
    const alternativas = faixas.map((faixa) => {
      if (faixa === "90+") return "ipc_score.gte.90";
      if (faixa === "75-89") return "and(ipc_score.gte.75,ipc_score.lt.90)";
      if (faixa === "60-74") return "and(ipc_score.gte.60,ipc_score.lt.75)";
      // `<60`: a tela trata nota nula como 0, então nula entra nesta faixa.
      return "or(ipc_score.lt.60,ipc_score.is.null)";
    });
    q = q.or(alternativas.join(","));
  }

  // Item 29 (reverificacao 2026-12-05): estagio do ciclo de vida. Empresa
  // anterior a migration 20261206180000 pode estar com nulo; o trigger
  // BEFORE INSERT so cobre insercao nova, entao "lead" inclui o nulo — que e
  // o padrao que a tela exibe para nulo.
  const etapas = Array.from(filtros.selectedStages ?? []).filter((e) => typeof e === "string" && e !== "");
  if (etapas.length > 0) {
    const temLead = etapas.includes("lead");
    const reais = etapas.filter((e) => e !== "lead");
    const alternativas = reais.map((e) => `lifecycle_stage.eq.${valorOr(e)}`);
    if (temLead) alternativas.push("lifecycle_stage.is.null");
    q = q.or(alternativas.join(","));
  }

  return q as unknown as Q;
}


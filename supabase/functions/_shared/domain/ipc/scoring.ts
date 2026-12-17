/**
 * Scoring IPC — a UNICA implementacao que roda de verdade (persiste `ipc_score`
 * via `gmaps-proxy`). Nao recriar copia no front: ja existiu `src/lib/ipc.ts`
 * com pesos e regras diferentes destes, nunca importada por componente nenhum,
 * e foi removida para nao convergir em codigo morto divergente de novo.
 */
import { normalizarCriterios } from "./normalizarCriterios.ts";

/** Criterios que o calculo sabe avaliar (ids gravados por `ICPConfigView`). */
export type CriterioId = "sector" | "location" | "employees" | "revenue" | "online_presence";

/** Niveis do criterio `online_presence` na tela: forte = site + redes. */
export type NivelPresencaOnline = "strong" | "medium" | "any";

export interface CompanyData {
  /** Setor: `category`/`type` vem do mapeamento do GMaps, `sector` da coluna. */
  category?: string;
  type?: string;
  sector?: string | null;
  /** Local: `address`/`city` do mapeamento, `location` da coluna. */
  address?: string;
  city?: string;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  web_site?: string | null;
  rating?: string | number | null;
  /** Coluna de texto livre ("120", "50-200", "ME"). Etapa 097. */
  employees?: string | number | null;
  /** Coluna numerica de faturamento anual. Etapa 097. */
  revenue?: string | number | null;
  instagram_url?: string | null;
  linkedin_url?: string | null;
  /** Linha crua do GMaps; usada como ultimo recurso para a avaliacao. */
  raw_data?: unknown;
}

export interface IPCHittingCriteria {
  sectors?: string[];
  locations?: string[];
  /** Faixa [min, max] de numero de funcionarios. Etapa 097. */
  employees?: [number, number] | null;
  /** Faixa [min, max] de faturamento anual. Etapa 097. */
  revenue?: [number, number] | null;
  /** Nivel minimo de presenca online exigido. Etapa 097. */
  onlinePresence?: NivelPresencaOnline | null;
  /**
   * Peso de cada criterio do perfil, ja com o padrao aplicado (etapa 096).
   * Quem declara o peso declara o criterio: o peso entra no divisor mesmo
   * quando o criterio nao e atendido, senao mudar o peso nao mudaria nada.
   */
  pesos?: Partial<Record<CriterioId, number>>;
}

/**
 * Metade da nota vem da aderencia ao perfil ideal, repartida entre os
 * criterios na proporcao dos pesos; a outra metade vem dos sinais de contato
 * (e-mail 15 + telefone 10 + site 10 + avaliacao 15 = 50).
 *
 * Com os pesos do formato legado (`sector` 30 / `location` 20) a conta devolve
 * exatamente os 30 e 20 pontos da formula antiga — e por isso que trocar a
 * formula nao mexe na nota de quem nunca abriu a tela de perfil ideal.
 */
export const PONTOS_PERFIL = 50;

const NIVEL_EXIGIDO: Record<NivelPresencaOnline, number> = { any: 0, medium: 1, strong: 2 };

function primeiroTexto(...valores: Array<string | null | undefined>): string {
  for (const valor of valores) {
    if (typeof valor === "string" && valor.trim()) return valor.trim();
  }
  return "";
}

/**
 * `rating` chega como texto ("4.8") e `revenue` como numero (coluna numerica),
 * entao o ponto e sempre separador decimal — nao ha conversao de formato
 * pt-BR aqui para nao transformar "4.8" em 48.
 */
function paraNumero(valor: unknown): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor === "string") {
    const n = parseFloat(valor.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Numeros presentes num texto livre: "50-200" -> [50, 200], "ME" -> []. */
function numerosEmTexto(valor: string | number | null | undefined): number[] {
  if (typeof valor === "number") return Number.isFinite(valor) ? [valor] : [];
  if (typeof valor !== "string") return [];
  return (valor.match(/\d+(?:[.,]\d+)?/g) ?? [])
    .map((t) => paraNumero(t))
    .filter((n): n is number => n !== null);
}

function dentroDaFaixa(faixa: [number, number], valores: number[]): boolean {
  if (valores.length === 0) return false;
  const [min, max] = faixa;
  // Texto livre pode trazer uma faixa ("50-200"): atende se as faixas se cruzam.
  return Math.max(...valores) >= min && Math.min(...valores) <= max;
}

/** 0 = sem site, 1 = site, 2 = site + rede social. */
function nivelDaEmpresa(company: CompanyData): number {
  const site = !!primeiroTexto(company.website, company.web_site);
  const social = !!primeiroTexto(company.instagram_url, company.linkedin_url);
  if (site && social) return 2;
  if (site) return 1;
  return 0;
}

function avaliacao(company: CompanyData): number {
  const direto = paraNumero(company.rating);
  if (direto !== null) return direto;
  const raw = (company.raw_data ?? {}) as Record<string, unknown>;
  return paraNumero(raw.rating) ?? 0;
}

function atendeCriterio(id: CriterioId, company: CompanyData, criteria: IPCHittingCriteria): boolean {
  switch (id) {
    case "sector": {
      const setor = primeiroTexto(company.category, company.type, company.sector).toLowerCase();
      return !!setor && !!criteria.sectors?.some((s) => setor.includes(s.toLowerCase()));
    }
    case "location": {
      const local = primeiroTexto(company.address, company.city, company.location).toLowerCase();
      return !!local && !!criteria.locations?.some((l) => local.includes(l.toLowerCase()));
    }
    case "employees":
      return !!criteria.employees && dentroDaFaixa(criteria.employees, numerosEmTexto(company.employees));
    case "revenue": {
      const valor = paraNumero(company.revenue);
      return !!criteria.revenue && valor !== null && dentroDaFaixa(criteria.revenue, [valor]);
    }
    case "online_presence": {
      if (!criteria.onlinePresence) return false;
      return nivelDaEmpresa(company) >= NIVEL_EXIGIDO[criteria.onlinePresence];
    }
  }
}

/**
 * Aderencia ao perfil em pontos (0..PONTOS_PERFIL). Cada criterio leva a fatia
 * do seu peso sobre a soma dos pesos do perfil: dobrar o peso de setor dobra o
 * quanto setor vale na nota. Todos os pesos em zero = perfil sem relevancia
 * declarada, nenhum ponto de perfil (a nota fica so com os sinais de contato).
 */
function pontuarPerfil(company: CompanyData, criteria: IPCHittingCriteria): number {
  const pesos = criteria.pesos ?? {};
  const ids = Object.keys(pesos) as CriterioId[];
  const total = ids.reduce((soma, id) => soma + (pesos[id] ?? 0), 0);
  if (total <= 0) return 0;

  let pontos = 0;
  for (const id of ids) {
    const peso = pesos[id] ?? 0;
    if (peso <= 0) continue;
    if (atendeCriterio(id, company, criteria)) pontos += (PONTOS_PERFIL * peso) / total;
  }
  return pontos;
}

/**
 * Pontuacao IPC de uma empresa (0..100). Fonte unica da formula (etapa 095):
 * o motor de fluxos tinha copia propria, com valores diferentes para os mesmos
 * criterios, e a mesma empresa recebia duas notas.
 *
 * `criteria` e o conteudo cru de `ipc_config.criteria` — lista da tela ou
 * objeto legado `{ sectors, locations }`; `undefined` (organizacao sem perfil
 * configurado) mantem a linha de base de 50 pontos.
 */
export function calculateIPCScore(
  company: CompanyData,
  criteria?: IPCHittingCriteria | unknown,
): number {
  // Etapa 093: a tela grava `criteria` como lista de criterios; aqui ele e
  // traduzido para o objeto que o calculo usa, com os pesos da etapa 096.
  const normalizado = normalizarCriterios(criteria);

  // 1. Aderencia ao perfil ideal (setor, local, funcionarios, faturamento,
  //    presenca online), ponderada pelos pesos da tela.
  let score = normalizado ? pontuarPerfil(company, normalizado) : 50;

  // 2. Sinais de contato
  if (company.email) score += 15;
  if (company.phone) score += 10;
  if (company.website || company.web_site) score += 10;

  // 3. Reputacao
  const rating = avaliacao(company);
  if (rating >= 4.5) {
    score += 15;
  } else if (rating >= 4.0) {
    score += 10;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

import type { CriterioId, IPCHittingCriteria, NivelPresencaOnline } from "./scoring.ts";

/**
 * Etapa 093 (G28-1): a tela de perfil ideal grava `ipc_config.criteria` como
 * lista de criterios com `id`/`value`/`weight` (ver `src/hooks/useICPConfig.ts`),
 * mas o calculo sempre leu um objeto `{ sectors, locations }`. Lista e valor
 * "verdadeiro" em JS, entao o `else { score = 50 }` nunca rodava e setor/local
 * somavam zero — teto real de 50 pontos, abaixo dos limites de qualificacao
 * (60/70/75). Aceita os dois formatos porque pode haver registro gravado em
 * cada um; nao converte dado nenhum.
 *
 * Etapa 096: a traducao passa a devolver tambem o peso de cada criterio, e a
 * etapa 097 acrescenta `employees`, `revenue` e `online_presence` — os tres
 * criterios que a tela oferecia e nenhum calculo lia.
 */

interface CriterionLike {
  id?: unknown;
  value?: unknown;
  weight?: unknown;
}

/** Apelidos aceitos para cada criterio (a tela grava os ids em ingles). */
const ALIAS_ID: Record<string, CriterioId> = {
  sector: "sector",
  setor: "sector",
  location: "location",
  localizacao: "location",
  "localização": "location",
  employees: "employees",
  funcionarios: "employees",
  "funcionários": "employees",
  revenue: "revenue",
  faturamento: "revenue",
  online_presence: "online_presence",
  onlinepresence: "online_presence",
  presenca_online: "online_presence",
};

/**
 * Peso do formato legado `{ sectors, locations }`, que nao guarda peso nenhum:
 * sao os proprios valores da formula antiga (setor 30 / local 20), para que a
 * nota de quem nunca abriu a tela de perfil ideal continue identica.
 */
export const PESOS_LEGADO: Partial<Record<CriterioId, number>> = { sector: 30, location: 20 };

/**
 * Padrao para criterio da lista gravado sem `weight` (registro feito a mao ou
 * por versao antiga da tela): espelha `DEFAULT_CRITERIA` de
 * `src/hooks/useICPConfig.ts`.
 */
export const PESOS_PADRAO_TELA: Record<CriterioId, number> = {
  sector: 90,
  location: 70,
  employees: 60,
  revenue: 85,
  online_presence: 40,
};

function toList(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) {
    return value
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function toNumero(valor: unknown): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor === "string") {
    const n = parseFloat(valor.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Criterio `range` da tela: `[min, max]`, em qualquer ordem. */
function toFaixa(valor: unknown): [number, number] | null {
  if (!Array.isArray(valor)) {
    const unico = toNumero(valor);
    return unico === null ? null : [unico, unico];
  }
  const numeros = valor.map(toNumero).filter((n): n is number => n !== null);
  if (numeros.length === 0) return null;
  return [Math.min(...numeros), Math.max(...numeros)];
}

/** Criterio `select` da tela: nivel minimo de presenca online. */
function toNivel(valor: unknown): NivelPresencaOnline | null {
  const v = typeof valor === "string" ? valor.trim().toLowerCase() : "";
  if (v === "strong" || v === "forte") return "strong";
  if (v === "medium" || v === "media" || v === "média") return "medium";
  if (v === "any" || v === "qualquer") return "any";
  return null;
}

/** Peso 0..100; valor ausente ou invalido cai no padrao da tela. */
function toPeso(valor: unknown, padrao: number): number {
  const n = toNumero(valor);
  if (n === null) return padrao;
  return Math.min(100, Math.max(0, n));
}

function fromList(list: unknown): IPCHittingCriteria | null {
  if (!Array.isArray(list)) return null;
  const criteria: IPCHittingCriteria = { sectors: [], locations: [], pesos: {} };
  const pesos = criteria.pesos as Partial<Record<CriterioId, number>>;
  let found = false;
  for (const item of list as CriterionLike[]) {
    if (!item || typeof item !== "object") continue;
    const bruto = typeof item.id === "string" ? item.id.trim().toLowerCase() : "";
    const id = ALIAS_ID[bruto];
    if (!id) continue;
    switch (id) {
      case "sector":
        criteria.sectors = toList(item.value);
        break;
      case "location":
        criteria.locations = toList(item.value);
        break;
      case "employees":
        criteria.employees = toFaixa(item.value);
        break;
      case "revenue":
        criteria.revenue = toFaixa(item.value);
        break;
      case "online_presence":
        criteria.onlinePresence = toNivel(item.value);
        break;
    }
    pesos[id] = toPeso(item.weight, PESOS_PADRAO_TELA[id]);
    found = true;
  }
  return found ? criteria : null;
}

/**
 * Devolve sempre o objeto que `calculateIPCScore` espera, venha a entrada
 * como lista (formato da tela) ou como objeto (formato legado). `undefined`
 * continua `undefined` para preservar a linha de base de 50 pontos quando a
 * organizacao ainda nao configurou nada.
 */
export function normalizarCriterios(raw: unknown): IPCHittingCriteria | undefined {
  if (raw === null || raw === undefined) return undefined;

  if (Array.isArray(raw)) {
    // Lista de criterios (formato da tela). Lista vazia = nada configurado.
    return fromList(raw) ?? undefined;
  }

  if (typeof raw === "string") {
    try {
      return normalizarCriterios(JSON.parse(raw));
    } catch {
      return undefined;
    }
  }

  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    // Objeto no formato antigo: `{ sectors: [...], locations: [...] }`.
    if ("sectors" in obj || "locations" in obj) {
      return {
        sectors: toList(obj.sectors),
        locations: toList(obj.locations),
        pesos: { ...PESOS_LEGADO },
      };
    }
    // Objeto embrulhando a lista: `{ criteria: [...] }`.
    if (Array.isArray(obj.criteria)) return fromList(obj.criteria) ?? undefined;
  }

  return undefined;
}

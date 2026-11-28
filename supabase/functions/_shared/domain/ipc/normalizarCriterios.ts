import type { IPCHittingCriteria } from "./scoring.ts";

/**
 * Etapa 093 (G28-1): a tela de perfil ideal grava `ipc_config.criteria` como
 * lista de criterios com `id`/`value`/`weight` (ver `src/hooks/useICPConfig.ts`),
 * mas o calculo sempre leu um objeto `{ sectors, locations }`. Lista e valor
 * "verdadeiro" em JS, entao o `else { score = 50 }` nunca rodava e setor/local
 * somavam zero — teto real de 50 pontos, abaixo dos limites de qualificacao
 * (60/70/75). Aceita os dois formatos porque pode haver registro gravado em
 * cada um; nao converte dado nenhum.
 */

interface CriterionLike {
  id?: unknown;
  value?: unknown;
}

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

function fromList(list: unknown): IPCHittingCriteria | null {
  if (!Array.isArray(list)) return null;
  const criteria: IPCHittingCriteria = { sectors: [], locations: [] };
  let found = false;
  for (const item of list as CriterionLike[]) {
    if (!item || typeof item !== "object") continue;
    const id = typeof item.id === "string" ? item.id.toLowerCase() : "";
    if (id === "sector" || id === "setor") {
      criteria.sectors = toList(item.value);
      found = true;
    } else if (id === "location" || id === "localizacao") {
      criteria.locations = toList(item.value);
      found = true;
    }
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
      };
    }
    // Objeto embrulhando a lista: `{ criteria: [...] }`.
    if (Array.isArray(obj.criteria)) return fromList(obj.criteria) ?? undefined;
  }

  return undefined;
}
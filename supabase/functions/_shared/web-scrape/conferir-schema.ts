/**
 * Conferência do JSON que a IA devolve contra o schema pedido (E076 / I05-F1).
 *
 * O schema chega da tela como um objeto simples: campo -> tipo ou lista de
 * tipos (`SCHEMA_PADRAO` em `src/components/lux/monitoring/webScrapeExtract.ts`):
 *   - `"string" | "number" | "boolean" | "object" | "array" | "null"`
 *   - `["string"]` = lista (array) cujo item é `string`
 *   - `"string|number"` = alternativas
 * O que não está no schema, ou veio com tipo diferente, é descartado e
 * devolvido em `descartados` para o painel mostrar.
 */

export interface ResultadoConferencia {
  /** Só as chaves pedidas, com tipo aceito. */
  mantidos: Record<string, unknown>;
  /** Campos que a IA trouxe fora do schema ou com tipo errado. */
  descartados: Array<{
    campo: string;
    motivo: "fora_do_schema" | "tipo_errado";
    esperado: string;
    recebido: string;
  }>;
}

/** Cada opção é um tipo aceito; `any` (lista vazia) = qualquer valor. */
interface Opcoes {
  aceitos: string[];
  textos: string[];
}

function tipoDe(valor: unknown): string {
  if (valor === null) return "null";
  if (Array.isArray(valor)) return "array";
  return typeof valor;
}

function opcoesDe(definicao: unknown): Opcoes {
  if (Array.isArray(definicao)) {
    const item = definicao
      .filter((d): d is string => typeof d === "string")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    if (
      item.length === 0 ||
      item.includes("any") ||
      item.includes("qualquer")
    ) {
      return { aceitos: [], textos: [] };
    }
    return { aceitos: ["array"], textos: [`array<${item.join("|")}>`] };
  }
  if (typeof definicao === "string") {
    const tipos = definicao
      .split("|")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    if (
      tipos.length === 0 ||
      tipos.includes("any") ||
      tipos.includes("qualquer")
    ) {
      return { aceitos: [], textos: [] };
    }
    return { aceitos: tipos, textos: tipos };
  }
  // Campo sem definição de tipo (ex.: {} ou null) aceita o valor tal qual.
  return { aceitos: [], textos: [] };
}

function aceita(opcoes: Opcoes, valor: unknown): boolean {
  if (opcoes.aceitos.length === 0) return true;
  return opcoes.aceitos.includes(tipoDe(valor));
}

function textoEsperado(opcoes: Opcoes): string {
  if (opcoes.textos.length === 0) return "any";
  return opcoes.textos.join(" ou ");
}

/**
 * Mantém só os campos do schema pedido, conferindo o tipo de cada um.
 * Campo pedido que a IA omitiu simplesmente não aparece em `mantidos` (não é
 * motivo de descarte). Raiz que não é objeto vira um descarte único `(raiz)`.
 */
export function conferirComSchema(
  extracted: unknown,
  schema: Record<string, unknown> | null | undefined,
): ResultadoConferencia {
  const campos =
    schema && typeof schema === "object" ? Object.keys(schema) : [];
  const descartados: ResultadoConferencia["descartados"] = [];
  const mantidos: Record<string, unknown> = {};

  if (
    extracted === null ||
    typeof extracted !== "object" ||
    Array.isArray(extracted)
  ) {
    return {
      mantidos: {},
      descartados:
        campos.length > 0
          ? [
              {
                campo: "(raiz)",
                motivo: "tipo_errado",
                esperado: "object",
                recebido: tipoDe(extracted),
              },
            ]
          : [],
    };
  }

  const obj = extracted as Record<string, unknown>;
  for (const campo of Object.keys(obj)) {
    if (!campos.includes(campo)) {
      descartados.push({
        campo,
        motivo: "fora_do_schema",
        esperado: "(campo não pedido)",
        recebido: tipoDe(obj[campo]),
      });
      continue;
    }
    const opcoes = opcoesDe(schema![campo]);
    if (!aceita(opcoes, obj[campo])) {
      descartados.push({
        campo,
        motivo: "tipo_errado",
        esperado: textoEsperado(opcoes),
        recebido: tipoDe(obj[campo]),
      });
      continue;
    }
    mantidos[campo] = obj[campo];
  }
  return { mantidos, descartados };
}

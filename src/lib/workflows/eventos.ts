/**
 * Gatilhos por evento do workflow (item E3 do `02-gaps-enterprise.md`).
 *
 * A lista de eventos é a mesma do engine (`supabase/functions/workflow-engine/
 * eventos.ts`); aqui ficam só os rótulos da UI e a leitura do config.
 */
export const EVENTOS_DE_WORKFLOW = [
  "lead_criado",
  "negocio_mudou_estagio",
  "sinal_de_intencao",
] as const;

export type EventoDeWorkflow = (typeof EVENTOS_DE_WORKFLOW)[number];

export type GatilhoDeWorkflow = {
  event: EventoDeWorkflow;
  /** Todos os pares precisam bater com o contexto do evento. Vazio = qualquer. */
  filtro: Record<string, string>;
};

export const ROTULOS_DE_EVENTO: Record<EventoDeWorkflow, { titulo: string; descricao: string }> = {
  lead_criado: {
    titulo: "Novo lead",
    descricao: "Uma empresa entra na base",
  },
  negocio_mudou_estagio: {
    titulo: "Negócio mudou de estágio",
    descricao: "Inclusive ao ganhar ou perder",
  },
  sinal_de_intencao: {
    titulo: "Sinal de intenção",
    descricao: "Contratação, expansão, notícia",
  },
};

/** Chaves de filtro oferecidas na UI, por evento. */
export const FILTROS_DE_EVENTO: Partial<Record<EventoDeWorkflow, { chave: string; opcoes: { valor: string; label: string }[] }>> = {
  negocio_mudou_estagio: {
    chave: "stage_kind",
    opcoes: [
      { valor: "won", label: "Só quando ganho" },
      { valor: "lost", label: "Só quando perdido" },
    ],
  },
};

export function ehEventoDeWorkflow(valor: unknown): valor is EventoDeWorkflow {
  return typeof valor === "string" && (EVENTOS_DE_WORKFLOW as readonly string[]).includes(valor);
}

/** Valor do `Select` que representa "sem filtro" na UI. */
export const TODOS_OS_VALORES = "todos";

/** Gatilhos válidos de `workflow.config`; entradas malformadas são ignoradas. */
export function gatilhosDoWorkflow(config: unknown): GatilhoDeWorkflow[] {
  const bruto = (config as { triggers?: unknown } | null | undefined)?.triggers;
  if (!Array.isArray(bruto)) return [];

  const gatilhos: GatilhoDeWorkflow[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const { event, filtro } = item as { event?: unknown; filtro?: unknown };
    if (!ehEventoDeWorkflow(event)) continue;
    const filtroNormalizado: Record<string, string> = {};
    if (filtro && typeof filtro === "object" && !Array.isArray(filtro)) {
      for (const [chave, valor] of Object.entries(filtro as Record<string, unknown>)) {
        if (typeof valor === "string" || typeof valor === "number" || typeof valor === "boolean") {
          filtroNormalizado[chave] = String(valor);
        }
      }
    }
    gatilhos.push({ event, filtro: filtroNormalizado });
  }
  return gatilhos;
}

/** Liga/desliga um evento. Ao ligar, já entra com filtro vazio (qualquer caso). */
export function alternarGatilhoNaLista(
  gatilhos: GatilhoDeWorkflow[],
  evento: EventoDeWorkflow,
): GatilhoDeWorkflow[] {
  if (gatilhos.some((g) => g.event === evento)) {
    return gatilhos.filter((g) => g.event !== evento);
  }
  return [...gatilhos, { event: evento, filtro: {} }];
}

/** Troca o filtro do evento. `todos` remove a chave (volta a casar sempre). */
export function aplicarFiltroNoGatilho(
  gatilhos: GatilhoDeWorkflow[],
  evento: EventoDeWorkflow,
  valor: string,
): GatilhoDeWorkflow[] {
  const opcoes = FILTROS_DE_EVENTO[evento];
  if (!opcoes) return gatilhos;
  return gatilhos.map((g) => {
    if (g.event !== evento) return g;
    const filtro = { ...g.filtro };
    if (valor === TODOS_OS_VALORES) delete filtro[opcoes.chave];
    else filtro[opcoes.chave] = valor;
    return { ...g, filtro };
  });
}

export function rotuloDoGatilho(gatilho: GatilhoDeWorkflow): string {
  const titulo = ROTULOS_DE_EVENTO[gatilho.event].titulo;
  const opcoes = FILTROS_DE_EVENTO[gatilho.event];
  const filtro = opcoes ? gatilho.filtro[opcoes.chave] : undefined;
  if (!opcoes || !filtro) return titulo;
  const rotulo = opcoes.opcoes.find((o) => o.valor === filtro)?.label ?? `${opcoes.chave} = ${filtro}`;
  return `${titulo} · ${rotulo}`;
}
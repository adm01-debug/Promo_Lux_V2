/**
 * Gatilhos por evento: o workflow deixa de rodar só pela agenda e passa a
 * rodar quando algo acontece (lead criado, negócio mudou de estágio, sinal de
 * intenção registrado).
 *
 * A regra mora aqui, fora do `index.ts`, para ser testável sem subir o servidor.
 * A configuração vive em `workflows.config.triggers` — não precisa de tabela
 * nova e é gravada pela action `update-triggers` (mesmo lugar de
 * `schedule_minutes`, que a agenda já usa).
 */
/**
 * Cliente mínimo que a regra precisa: só leitura encadeável de `workflows`.
 * Tipar aqui (em vez de importar o SDK por URL) mantém o módulo importável
 * pelo vitest, que não resolve `https:` no loader padrão.
 */
export type LeitorDeWorkflows = {
  from: (tabela: "workflows") => {
    select: (colunas: string) => {
      eq: (coluna: string, valor: string) => {
        eq: (coluna: string, valor: string) => {
          is: (coluna: string, valor: null) => {
            order: (coluna: string, opcoes: { ascending: boolean }) => PromiseLike<{
              data: unknown[] | null;
              error: unknown;
            }>;
          };
        };
      };
    };
  };
};

export const EVENTOS_DE_WORKFLOW = [
  "lead_criado",
  "negocio_mudou_estagio",
  "sinal_de_intencao",
] as const;

export type EventoDeWorkflow = (typeof EVENTOS_DE_WORKFLOW)[number];

/** Teto de gatilhos por workflow: evita config gigante e disparo em cascata. */
export const MAX_GATILHOS = 10;
/** Teto de workflows disparados por um único evento (uma invocação da edge). */
export const MAX_DISPAROS_POR_EVENTO = 10;

export type GatilhoDeWorkflow = {
  event: EventoDeWorkflow;
  /** Todos os pares precisam bater com o contexto do evento. Vazio = qualquer. */
  filtro: Record<string, string>;
};

export type WorkflowComGatilho = {
  id: string;
  name: string | null;
  organization_id: string;
  user_id: string;
  config: unknown;
};

function ehEventoValido(valor: unknown): valor is EventoDeWorkflow {
  return typeof valor === "string" && (EVENTOS_DE_WORKFLOW as readonly string[]).includes(valor);
}

function filtroValido(valor: unknown): Record<string, string> {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {};
  const filtro: Record<string, string> = {};
  for (const [chave, bruto] of Object.entries(valor as Record<string, unknown>)) {
    if (!chave) continue;
    if (typeof bruto !== "string" && typeof bruto !== "number" && typeof bruto !== "boolean") continue;
    filtro[chave] = String(bruto);
  }
  return filtro;
}

/**
 * Gatilhos válidos de `workflows.config`. Descarta entradas malformadas de
 * configs antigas em vez de rejeitar o workflow inteiro.
 */
export function normalizarGatilhos(configDoWorkflow: unknown): GatilhoDeWorkflow[] {
  const cfg = (configDoWorkflow ?? {}) as { triggers?: unknown };
  const bruto = cfg.triggers;
  if (!Array.isArray(bruto)) return [];

  const gatilhos: GatilhoDeWorkflow[] = [];
  const vistos = new Set<string>();
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const { event, filtro } = item as { event?: unknown; filtro?: unknown };
    if (!ehEventoValido(event)) continue;
    const filtroNormalizado = filtroValido(filtro);
    const chave = `${event}:${JSON.stringify(filtroNormalizado)}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    gatilhos.push({ event, filtro: filtroNormalizado });
    if (gatilhos.length >= MAX_GATILHOS) break;
  }
  return gatilhos;
}

/**
 * O gatilho casa com o contexto do evento? Filtro vazio casa sempre; cada
 * chave precisa existir no contexto com o mesmo valor (comparação de texto,
 * para `stage_kind`/`stage_id` funcionarem iguais vindos do banco ou do front).
 */
export function gatilhoCasa(gatilho: GatilhoDeWorkflow, contexto: Record<string, unknown>): boolean {
  const chaves = Object.keys(gatilho.filtro);
  if (chaves.length === 0) return true;
  return chaves.every((chave) => {
    const valor = contexto[chave];
    if (valor === undefined || valor === null) return false;
    return String(valor) === gatilho.filtro[chave];
  });
}

/**
 * Workflows ativos da organização que devem rodar para este evento.
 * A leitura é por organização (poucos workflows por tenant) e o filtro de
 * gatilho é aplicado em memória — o mesmo critério de `agenda.ts`.
 */
export async function workflowsGatilhados(
  supabase: LeitorDeWorkflows,
  organizationId: string,
  evento: EventoDeWorkflow,
  contexto: Record<string, unknown>,
): Promise<WorkflowComGatilho[]> {
  const { data, error } = await supabase
    .from("workflows")
    .select("id, name, organization_id, user_id, config")
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  if (error) throw error;

  const linhas = (data ?? []) as unknown as WorkflowComGatilho[];
  const casados: WorkflowComGatilho[] = [];
  for (const wf of linhas) {
    const temGatilho = normalizarGatilhos(wf.config).some(
      (gatilho) => gatilho.event === evento && gatilhoCasa(gatilho, contexto),
    );
    if (!temGatilho) continue;
    casados.push(wf);
    if (casados.length >= MAX_DISPAROS_POR_EVENTO) break;
  }
  return casados;
}
import type { WorkflowPhase, WorkflowStep } from "@/lib/api/workflows";

// Modelos prontos de workflow (gap E8 do `02-gaps-enterprise.md`).
//
// O motor (`supabase/functions/workflow-engine`) executa as fases `scrape`,
// `enrich` e `ipc_score` — `_shared/workflow-phases.ts` — e também os passos de
// ação (`_shared/workflow-steps.ts`, `executarPassosDeAcao`): `email`, `wait`,
// `condition`, `filter`, `notify`, `webhook` e `tag`. Antes desta etapa o
// comentário dizia o contrário e nenhum modelo usava passo de ação, então o
// modelo de cadência abaixo (e-mail, espera e condição) não existia.

export interface WorkflowTemplate {
  id: string;
  nome: string;
  descricao: string;
  passos: WorkflowStep[];
}

const passo = (
  id: string,
  type: WorkflowStep["type"],
  label: string,
  phase: WorkflowPhase,
  config: Record<string, unknown>,
): WorkflowStep => ({ id, type, label, phase, config });

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "prospeccao-outbound",
    nome: "Prospecção outbound",
    descricao: "Coleta leads pelo Google Maps, enriquece e separa só quem tem score ICP alto.",
    passos: [
      passo("t1-coleta", "scrape", "Coletar leads", "scrape", { keywords: "brindes corporativos, fornecedor brindes", limit: "50" }),
      passo("t1-enriquecer", "enrich", "Enriquecer com CNPJ", "enrich", {}),
      passo("t1-filtro", "filter", "Só score ICP ≥ 60", "ipc_score", { field: "ipc_score", operator: "gte", value: "60" }),
    ],
  },
  {
    id: "enriquecimento-em-massa",
    nome: "Enriquecimento em massa",
    descricao: "Passa a base já carregada pelo enriquecimento de CNPJ e contatos, sem coletar de novo.",
    passos: [
      passo("t2-enriquecer", "enrich", "Enriquecer base", "enrich", {}),
      passo("t2-filtro", "filter", "Mantém quem tem e-mail ou telefone", "ipc_score", { field: "has_contact", operator: "eq", value: "true" }),
    ],
  },
  {
    id: "qualificacao-por-score",
    nome: "Qualificação por score",
    descricao: "Recalcula o IPC da base e mantém apenas as empresas qualificadas.",
    passos: [
      passo("t3-filtro", "filter", "Recalcular e filtrar score", "ipc_score", { field: "ipc_score", operator: "gte", value: "60" }),
    ],
  },
  {
    id: "coleta-focada",
    nome: "Coleta focada por região",
    descricao: "Coleta um nicho específico com limite baixo, para testar uma praça nova sem gastar cota.",
    passos: [
      passo("t4-coleta", "scrape", "Coletar nicho", "scrape", { keywords: "gráfica rápida", limit: "20" }),
      passo("t4-filtro", "filter", "Só score ICP ≥ 50", "ipc_score", { field: "ipc_score", operator: "gte", value: "50" }),
    ],
  },
  {
    // O `wait` no meio faz o motor pausar o run e retomar sozinho
    // (`_shared/workflow-steps.ts` → `pausadoEm`), que é o que separa
    // cadência de um disparo único.
    id: "cadencia-email",
    nome: "Cadência por e-mail",
    descricao: "Qualifica o lead, manda o primeiro e-mail, espera dois dias e envia o retorno só para quem abriu.",
    passos: [
      passo("t5-filtro", "filter", "Só score ICP ≥ 60", "ipc_score", { field: "ipc_score", operator: "gte", value: "60" }),
      passo("t5-email", "email", "Primeiro contato", "ipc_score", {
        subject: "Uma ideia de brinde para {nome_fantasia}",
        body: "Olá! Vi que a {nome_fantasia} atua em {cidade} e preparei uma sugestão de brinde personalizado. Posso enviar?",
      }),
      passo("t5-espera", "wait", "Aguardar 2 dias", "ipc_score", { amount: "2", unit: "days" }),
      passo("t5-condicao", "condition", "Abriu o e-mail?", "ipc_score", { field: "email_opened", operator: "eq", value: "true" }),
      passo("t5-retorno", "email", "Retorno para quem abriu", "ipc_score", {
        subject: "Re: Uma ideia de brinde para {nome_fantasia}",
        body: "Voltei porque acredito que essa ideia faz sentido para a {nome_fantasia}. Quer que eu mande o orçamento?",
      }),
    ],
  },
];

// Sequência própria: dois cliques no mesmo milissegundo não podem gerar o
// mesmo id, senão o React reconcilia os passos errados.
let seq = 0;

/** Clona os passos do modelo com ids novos, para não colidir com o workflow atual. */
export const passosDoModelo = (template: WorkflowTemplate): WorkflowStep[] => {
  seq += 1;
  return template.passos.map((p, i) => ({
    ...p,
    id: `step-${Date.now()}-${seq}-${i}`,
    config: { ...p.config },
  }));
};

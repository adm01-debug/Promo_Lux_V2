import type { WorkflowStep } from "@/components/automation/WorkflowEditor";
import type { WorkflowPhase } from "@/lib/api/workflows";

// Modelos prontos de workflow (gap E8 do `02-gaps-enterprise.md`).
//
// O motor (`supabase/functions/workflow-engine`) executa as fases
// `scrape`, `enrich` e `ipc_score` — `_shared/workflow-phases.ts`. Um fluxo sem
// nenhuma dessas fases não roda: o passo `email`, `wait` e `condition` só fazem
// sentido **depois** de uma coleta. Por isso todo modelo começa pela coleta e,
// no `cadencia-pos-coleta`, e-mail, espera e condição vêm depois dela.
//
// E041 / A-066: o modelo de cadência existe para o usuário ver a sequência
// certa (coletar → enriquecer → esperar → escrever → condição) sem criar um
// fluxo que o motor ignora.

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

export const TEMPLATE_CADENCIA: WorkflowTemplate = {
  id: "cadencia-pos-coleta",
  nome: "Cadência depois da coleta",
  descricao: "Coleta os leads e segue uma sequência: enriquecer, esperar, enviar e-mail e checar a resposta.",
  passos: [
    passo("t5-coleta", "scrape", "Coletar leads", "scrape", { keywords: "brindes corporativos", limit: "30" }),
    passo("t5-enriquecer", "enrich", "Enriquecer contatos", "enrich", {}),
    passo("t5-espera", "wait", "Esperar 2 dias", "enrich", { days: "2" }),
    passo("t5-email", "email", "Primeiro contato", "enrich", { assunto: "Uma ideia para {empresa}", corpo: "" }),
    passo("t5-condicao", "condition", "Respondeu?", "enrich", { field: "status", operator: "eq", value: "respondido" }),
  ],
};

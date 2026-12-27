import type { WorkflowStep } from "@/components/automation/WorkflowEditor";

// Modelos prontos de workflow (gap E8 do `02-gaps-enterprise.md`).
//
// O motor (`supabase/functions/workflow-engine`) executa as fases
// `scrape`, `enrich` e `ipc_score` — `_shared/workflow-phases.ts`. Os passos
// `email`, `wait`, `condition`, `notify`, `webhook` e `tag` existem no editor
// mas **não são executados** hoje, então nenhum modelo here usa esses tipos:
// entregar um modelo que não roda seria vender mentira ao usuário. Todos os
// modelos abaixo rodam de verdade no pipeline.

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
  phase: string,
  config: Record<string, unknown>,
): WorkflowStep => ({ id, type, label, phase, config });

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "prospeccao-outbound",
    nome: "Prospecção outbound",
    descricao:
      "Coleta leads pelo Google Maps, enriquece e separa só quem tem score ICP alto.",
    passos: [
      passo("t1-coleta", "scrape", "Coletar leads", "scrape", {
        keywords: "brindes corporativos, fornecedor brindes",
        limit: "50",
      }),
      passo("t1-enriquecer", "enrich", "Enriquecer com CNPJ", "enrich", {}),
      passo("t1-filtro", "filter", "Só score ICP ≥ 60", "ipc_score", {
        field: "ipc_score",
        operator: "gte",
        value: "60",
      }),
    ],
  },
  {
    id: "enriquecimento-em-massa",
    nome: "Enriquecimento em massa",
    descricao:
      "Passa a base já carregada pelo enriquecimento de CNPJ e contatos, sem coletar de novo.",
    passos: [
      passo("t2-enriquecer", "enrich", "Enriquecer base", "enrich", {}),
      passo(
        "t2-filtro",
        "filter",
        "Mantém quem tem e-mail ou telefone",
        "ipc_score",
        { field: "has_contact", operator: "eq", value: "true" },
      ),
    ],
  },
  {
    id: "qualificacao-por-score",
    nome: "Qualificação por score",
    descricao:
      "Recalcula o IPC da base e mantém apenas as empresas qualificadas.",
    passos: [
      passo("t3-filtro", "filter", "Recalcular e filtrar score", "ipc_score", {
        field: "ipc_score",
        operator: "gte",
        value: "60",
      }),
    ],
  },
  {
    id: "coleta-focada",
    nome: "Coleta focada por região",
    descricao:
      "Coleta um nicho específico com limite baixo, para testar uma praça nova sem gastar cota.",
    passos: [
      passo("t4-coleta", "scrape", "Coletar nicho", "scrape", {
        keywords: "gráfica rápida",
        limit: "20",
      }),
      passo("t4-filtro", "filter", "Só score ICP ≥ 50", "ipc_score", {
        field: "ipc_score",
        operator: "gte",
        value: "50",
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

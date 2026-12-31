import type { WorkflowStep } from "@/components/automation/WorkflowEditor";
import type { WorkflowPhase } from "@/lib/api/workflows";

// Modelos prontos de workflow (gap E8 do `02-gaps-enterprise.md`).
//
// O motor (`supabase/functions/workflow-engine`) executa as fases
// `scrape`, `enrich` e `ipc_score` — `_shared/workflow-phases.ts`. Um fluxo sem
// nenhuma dessas fases não produz empresa: `email`, `wait` e `condition` só fazem
// sentido **depois** de uma coleta, como no `cadencia-pos-coleta` (E041 / A-066).
// Passo de ação não declara fase, igual ao que o editor grava.
//
// A cadência confere a resposta depois da espera (`respondeu`), que o motor
// preenche na retomada, e só insiste com quem não respondeu.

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
  phase: WorkflowPhase | null,
  config: Record<string, unknown>,
): WorkflowStep => ({ id, type, label, ...(phase ? { phase } : {}), config });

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
    id: "cadencia-pos-coleta",
    nome: "Cadência depois da coleta",
    descricao: "Coleta, enriquece, escreve para todas com e-mail, espera 2 dias e insiste só com quem não respondeu.",
    passos: [
      passo("t5-coleta", "scrape", "Coletar leads", "scrape", { keywords: "brindes corporativos", limit: "30" }),
      passo("t5-enriquecer", "enrich", "Enriquecer contatos", "enrich", {}),
      passo("t5-filtro", "filter", "Só quem tem e-mail", "ipc_score", { field: "email", operator: "contains", value: "@" }),
      // Sem ninguém para escrever, o fluxo termina aqui em vez de esperar 2 dias.
      passo("t5-condicao", "condition", "Sobrou alguma?", null, { field: "email", operator: "contains", value: "@" }),
      passo("t5-email", "email", "Primeiro contato", null, {
        subject: "Uma ideia para {{empresa}}",
        alcance: "todas",
        body: "Olá!\n\nConheci a {{empresa}} e acredito que podemos ajudar com brindes corporativos para clientes e equipe.\n\nPosso enviar algumas opções para vocês avaliarem?",
      }),
      passo("t5-espera", "wait", "Esperar 2 dias", null, { amount: "2", unit: "days" }),
      passo("t5-sem-resposta", "filter", "Só quem não respondeu", "ipc_score", { field: "respondeu", operator: "eq", value: "false" }),
      passo("t5-ainda", "condition", "Falta alguém responder?", null, { field: "email", operator: "contains", value: "@" }),
      passo("t5-retomada", "email", "Retomar contato", null, {
        subject: "Sobre os brindes para a {{empresa}}",
        alcance: "todas",
        body: "Olá!\n\nPassando para saber se faz sentido conversarmos sobre brindes para a {{empresa}}.\n\nSe preferir, me diga o melhor momento.",
      }),
      passo("t5-aviso", "notify", "Avisar que terminou", null, {
        message: "A cadência insistiu com quem não respondeu em 2 dias. Confira as respostas e siga a conversa.",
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

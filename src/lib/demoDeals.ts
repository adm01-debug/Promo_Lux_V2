// Negócios e etapas de exemplo do modo demonstração (J8).
//
// A view de Negócios ficava fora da demonstração (`DEMO_UNSUPPORTED_VIEWS` em
// `src/lib/demoViews.ts`) porque `useDeals`/`useDealStages` tinham `enabled`
// preso à organização ativa: sem login, a tela abria vazia. Este módulo entrega
// um funil determinístico no formato real de `Deal`/`DealStage`.

import type { Deal, DealStage } from "@/hooks/useDeals";

const agora = Date.now();
const emDias = (dias: number) => new Date(agora + dias * 86_400_000).toISOString();

export const DEMO_DEAL_STAGES: DealStage[] = [
  // Demo: cores por token para o mesmo dado servir no tema claro e no escuro.
  { id: "ds-novo", name: "Novo lead", color: "hsl(var(--muted-foreground))", position: 0, probability: 10, type: "open" },
  { id: "ds-qualif", name: "Qualificado", color: "hsl(var(--info))", position: 1, probability: 30, type: "open" },
  { id: "ds-prop", name: "Proposta enviada", color: "hsl(var(--categoria-2))", position: 2, probability: 60, type: "open" },
  { id: "ds-ganho", name: "Ganho", color: "hsl(var(--success))", position: 3, probability: 100, type: "won" },
  { id: "ds-perdido", name: "Perdido", color: "hsl(var(--destructive))", position: 4, probability: 0, type: "lost" },
];

const titulo = (empresa: string, assunto: string) => `${empresa} — ${assunto}`;

export const DEMO_DEALS: Deal[] = [
  ["d-01", "TechNova Solutions", "Licenças anuais 120 vagas", "ds-prop", 48000, "c01", 2, emDias(14), "high"],
  ["d-02", "DataPulse Analytics", "Piloto de BI 3 meses", "ds-qualif", 12500, "c02", 5, emDias(30), "medium"],
  ["d-03", "CloudBridge Infra", "Migração de nuvem + suporte", "ds-novo", 96000, "c03", 8, emDias(60), "high"],
  ["d-04", "FinEdge Pagamentos", "Automação de cobrança", "ds-prop", 32500, "c04", 12, emDias(21), "medium"],
  ["d-05", "RetailMax Commerce", "Integração de loja física", "ds-ganho", 15200, "c06", 25, null, "medium"],
  ["d-06", "Agro Digital Plus", "Monitoramento de safra por IoT", "ds-qualif", 74000, "c08", 31, emDias(45), "high"],
  ["d-07", "CyberShield Segurança", "Pentest trimestral", "ds-novo", 21800, "c09", 36, emDias(75), "low"],
  ["d-08", "PayFlow Digital", "Antecipação de recebíveis", "ds-ganho", 56000, "c11", 40, null, "high"],
  ["d-09", "NeoBank Brasil", "Onboarding digital de clientes", "ds-prop", 134000, "c12", 44, emDias(10), "high"],
  ["d-10", "GreenEnergy Solar", "Portal de projetos solares", "ds-perdido", 28800, "c07", 52, null, "low"],
].map(([id, empresa, assunto, stage, valor, companyId, diasAtras, fecha, prioridade], i) => ({
  id: String(id),
  stage_id: String(stage),
  title: titulo(String(empresa), String(assunto)),
  description: null,
  value: Number(valor),
  currency: "BRL",
  company_id: String(companyId),
  stakeholder_id: null,
  expected_close_date: fecha ? String(fecha) : null,
  closed_at: stage === "ds-ganho" || stage === "ds-perdido" ? emDias(-Number(diasAtras) + 2) : null,
  lost_reason_id: null,
  lost_notes: stage === "ds-perdido" ? "Optou por fornecedor mais barato no momento." : null,
  priority: String(prioridade),
  tags: i % 3 === 0 ? ["expansao"] : i % 3 === 1 ? ["novo-negocio"] : ["renovacao"],
  position: i,
  created_at: emDias(-Number(diasAtras)),
  updated_at: emDias(-1),
  version: 1,
})) as unknown as Deal[];

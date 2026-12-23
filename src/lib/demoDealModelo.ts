// Modelo de lead score e atividades de exemplo do modo demonstração (I2/I5).
//
// `LeadScoreModelPanel` e o historico do negocio dependiam de organizacao ativa
// e de deals fechados no banco: sem login a tela mostrava "nenhum modelo" e o
// drawer nao listava nada. Aqui ficam os dados no mesmo formato das RPCs
// (`lead_score_modelo_ativo`) e da tabela `deal_activities`.

import type { LeadScoreModel } from "@/hooks/useLeadScoreModel";
import type { DealActivity } from "@/hooks/useDeals";

export const DEMO_LEAD_SCORE_MODEL: LeadScoreModel = {
  id: "demo-modelo-1",
  organization_id: "demo",
  versao: "v1-demo",
  treinado_em: new Date(Date.now() - 6 * 86_400_000).toISOString(),
  amostra_n: 42,
  positivos: 18,
  negativos: 24,
  acuracia: 0.81,
  limiar: 62,
  ativo: true,
  escala: { min: -1.85, max: 3.4 },
  pesos: {
    cargo_decisor: 1.42,
    cargo_gestor: 0.86,
    cargo_operacional: -0.54,
    tem_email: 0.32,
    tem_telefone: 0.28,
    tem_linkedin: 0.61,
    contato_30d: 1.12,
    confianca: 0.35,
    rede_ampla: 0.47,
  },
};

const minutosAtras = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

export const DEMO_DEAL_ACTIVITIES: Record<string, DealActivity[]> = {
  "d-01": [
    {
      id: "a-01",
      deal_id: "d-01",
      type: "conversation_intel",
      title: "Ligação comercial analisada",
      content: "Cliente pediu comparativo com a concorrente e quer fechar antes do fim do trimestre.",
      metadata: {
        talk_ratio: { vendedor: 38, cliente: 62 },
        audio: { format: "mp3", bytes: 812_304 },
      },
      created_at: minutosAtras(180),
    },
    {
      id: "a-02",
      deal_id: "d-01",
      type: "meeting",
      title: "Demonstração com o time de operações",
      content: "Apresentado o fluxo de aprovação e o relatório de produtividade.",
      metadata: null,
      created_at: minutosAtras(2_880),
    },
    {
      id: "a-03",
      deal_id: "d-01",
      type: "email",
      title: "Proposta comercial enviada",
      content: "Proposta com 120 vagas, suporte 8x5 e treinamento incluso.",
      metadata: null,
      created_at: minutosAtras(4_320),
    },
  ],
  "d-04": [
    {
      id: "a-04",
      deal_id: "d-04",
      type: "call",
      title: "Retorno sobre prazo de implantação",
      content: "Precisam do módulo de conciliação na primeira fase.",
      metadata: null,
      created_at: minutosAtras(1_440),
    },
  ],
  "d-09": [
    {
      id: "a-05",
      deal_id: "d-09",
      type: "note",
      title: "Área de segurança pediu questionário",
      content: "Enviar resposta do questionário de fornecedores até sexta.",
      metadata: null,
      created_at: minutosAtras(600),
    },
  ],
};

export const DEMO_ACTIVITY_ID = "demo-atividade-nova";

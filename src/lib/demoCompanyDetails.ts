// Dados de exemplo da aba de detalhes da empresa no modo demonstração (J8).
//
// Antes, abrir uma empresa no modo demo mostrava o cabeçalho preenchido e as abas
// Contatos/Sinais/Timeline vazias, porque `useCompanyDetails` só consultava o
// banco e em demo não há organização logada. Aqui cada empresa de
// `DEMO_COMPANIES_FULL` ganha contatos, sinais, timeline e tech stack próprios,
// montados com o mesmo formato que o hook devolve para dados reais.

import { DEMO_STAKEHOLDERS } from "@/lib/demoData";
import { montarTimeline, type CompanyTimelineEntry } from "@/lib/companyTimeline";

export interface DemoCompanyDetails {
  contacts: {
    id: string;
    full_name: string;
    role: string | null;
    email: string | null;
    linkedin_url: string | null;
    confidence_score: number | null;
  }[];
  signals: { id: string; type: string; signal: string; strength: string | null; details: string | null; created_at: string }[];
  timeline: CompanyTimelineEntry[];
  technologies: string[];
}

const agora = Date.now();
const diasAtras = (dias: number) => new Date(agora - dias * 86_400_000).toISOString();

/** Contato de exemplo por índice: reaproveita os nomes de `DEMO_STAKEHOLDERS`. */
const contatosDe = (i: number) => {
  const a = DEMO_STAKEHOLDERS[i % DEMO_STAKEHOLDERS.length];
  const b = DEMO_STAKEHOLDERS[(i + 3) % DEMO_STAKEHOLDERS.length];
  const dominio = (a.email ?? "exemplo.com.br").split("@")[1];
  return [
    { id: `${a.id}-${i}`, full_name: a.full_name, role: a.role, email: `contato@${dominio}`, linkedin_url: a.linkedin_url, confidence_score: a.confidence_score },
    { id: `${b.id}-${i}`, full_name: b.full_name, role: b.role, email: `contato@${dominio}`, linkedin_url: b.linkedin_url, confidence_score: Math.max(40, (b.confidence_score ?? 60) - 10) },
  ];
};

const SINAIS = [
  ["website_visit", "Visitou a página de preços", "high", "3 visitas à página de pricing em 24h"],
  ["content_download", "Baixou o guia de automação comercial", "medium", "Formulário preenchido com e-mail corporativo"],
  ["job_posting", "Abriu 3 vagas de SDR", "high", "Sinal de expansão do time comercial"],
  ["funding", "Rodada de investimento anunciada", "medium", "Captação noticiada na imprensa"],
  ["technology_change", "Trocou de provedor de nuvem", "low", "Mudança detectada na página de vagas"],
] as const;

const TECNOLOGIAS = [
  ["React", "Node.js", "PostgreSQL", "AWS", "HubSpot"],
  ["Salesforce", "Python", "Google Cloud", "Snowflake"],
  ["Java", "Oracle", "Azure", "SAP"],
  ["PHP", "MySQL", "Hostinger"],
  ["Vue.js", "Laravel", "DigitalOcean", "Notion"],
];

/**
 * Devolve os detalhes de exemplo da empresa `i`-ésima da lista demo. O
 * conteúdo é determinístico: a mesma empresa mostra sempre a mesma aba.
 */
export const detalhesDeExemplo = (i: number): DemoCompanyDetails => {
  const contacts = contatosDe(i);
  const signals = SINAIS.filter((_, k) => (k + i) % 2 === 0).map(([type, signal, strength, details], k) => ({
    id: `sig-${i}-${k}`,
    type,
    signal,
    strength,
    details,
    created_at: diasAtras(k + 1),
  }));

  const timeline = montarTimeline({
    sinais: signals.map((s) => ({ id: s.id, signal: s.signal, details: s.details, type: s.type, created_at: s.created_at })),
    negocios: [
      { id: `d-${i}`, title: "Projeto de automação comercial", created_at: diasAtras(30), closed_at: null, valor: 48000, moeda: "BRL" },
    ],
    atividades: [
      { id: `a-${i}-1`, title: "Ligação de qualificação", content: "Cliente pediu proposta com desconto para 3 meses.", type: "call", created_at: diasAtras(6) },
      { id: `a-${i}-2`, title: "Reunião de demonstração", content: "Demonstração do funil e da automação de campanhas.", type: "meeting", created_at: diasAtras(12) },
    ],
    tarefas: [
      { id: `t-${i}-1`, title: "Enviar proposta comercial", description: "Prazo combinado com o cliente.", due_at: diasAtras(-3), completed: false, created_at: diasAtras(5) },
    ],
    eventos: [
      { id: `ev-${i}-1`, event_type: "open", occurred_at: diasAtras(2), url: null, campanha: "Outbound Q4", etapa: null },
      { id: `ev-${i}-2`, event_type: "click", occurred_at: diasAtras(2), url: "https://lux.app/precos", campanha: "Outbound Q4", etapa: null },
      { id: `ev-${i}-3`, event_type: "reply", occurred_at: diasAtras(1), url: null, campanha: "Outbound Q4", etapa: null },
    ],
    scores: [
      { id: `s-${i}-1`, score_anterior: 58, score_novo: 74, origem: "intent", created_at: diasAtras(4) },
    ],
    nps: [
      { id: `n-${i}-1`, score: 9, comment: "Time muito atencioso.", responded_at: diasAtras(20) },
    ],
    ciclo: { estagio: i % 2 === 0 ? "opportunity" : "qualified", em: diasAtras(8) },
    criadaEm: diasAtras(120 + i * 5),
    enriquecida: true,
    contatos: contacts.length,
  });

  return { contacts, signals, timeline, technologies: TECNOLOGIAS[i % TECNOLOGIAS.length] };
};

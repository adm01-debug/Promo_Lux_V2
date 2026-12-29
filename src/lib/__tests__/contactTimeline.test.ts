<<<<<<< HEAD
import { describe, it, expect } from "vitest";
import {
  cortaTexto,
  FINALIDADE_CONSENTIMENTO,
  montarTimelineContato,
  resumoDoContato,
  type FonteTimelineContato,
} from "../contactTimeline";

const base = (extra: Partial<FonteTimelineContato> = {}): FonteTimelineContato => ({
  campanhas: [],
  eventos: [],
  negocios: [],
  atividades: [],
  consentimentos: [],
  criadoEm: null,
  ...extra,
});

describe("E100 — timeline do contato", () => {
  it("ordena da mais recente para a mais antiga", () => {
    const t = montarTimelineContato(
      base({
        criadoEm: "2026-01-01T10:00:00Z",
        consentimentos: [{ id: "c1", finalidade: "marketing", status: "granted", created_at: "2026-02-01T10:00:00Z" }],
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: null, bounced_at: null, unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "camp", campanha: "Inverno" },
        ],
      }),
    );
    expect(t.map((e) => e.id)).toEqual(["recipient-sent-r1", "consent-c1", "created"]);
  });

  it("mostra envio, abertura e resposta como fatos distintos", () => {
    const t = montarTimelineContato(
      base({
        eventos: [
          { id: "e1", event_type: "sent", occurred_at: "2026-03-01T10:00:00Z", url: null, campanha: "Inverno" },
          { id: "e2", event_type: "open", occurred_at: "2026-03-01T12:00:00Z", url: null, campanha: "Inverno" },
          { id: "e3", event_type: "reply", occurred_at: "2026-03-02T09:00:00Z", url: null, campanha: "Inverno" },
        ],
      }),
    );
    expect(t.map((e) => e.action)).toEqual(["Resposta recebida", "E-mail aberto", "E-mail enviado"]);
    expect(t.every((e) => e.detail.includes("Inverno"))).toBe(true);
  });

  it("não duplica o fato quando o destinatário e o evento têm a mesma informação", () => {
    // Campanha moderna grava nos dois lugares: sem isso o vendedor veria
    // "E-mail enviado" duas vezes na mesma data.
    const t = montarTimelineContato(
      base({
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: "2026-03-02T09:00:00Z", bounced_at: null, unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "camp", campanha: "Inverno" },
        ],
        eventos: [
          { id: "e1", event_type: "sent", occurred_at: "2026-03-01T10:00:00Z", url: null, campanha: "Inverno" },
          { id: "e2", event_type: "reply", occurred_at: "2026-03-02T09:00:00Z", url: null, campanha: "Inverno" },
        ],
      }),
    );
    const enviados = t.filter((e) => e.action === "E-mail enviado");
    const respostas = t.filter((e) => e.action === "Resposta recebida");
    expect(enviados).toHaveLength(1);
    expect(respostas).toHaveLength(1);
  });

  it("usa o destinatário quando a campanha antiga não gravou evento", () => {
    const t = montarTimelineContato(
      base({
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: null, bounced_at: null, unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "camp", campanha: "Verão" },
        ],
      }),
    );
    expect(t).toHaveLength(1);
    expect(t[0].action).toBe("E-mail enviado");
  });

  it("separa negócio aberto do desfecho", () => {
    const t = montarTimelineContato(
      base({
        negocios: [
          { id: "d1", title: "Brindes 2027", created_at: "2026-03-01T10:00:00Z", closed_at: "2026-04-01T10:00:00Z", valor: 12000, moeda: "BRL" },
        ],
      }),
    );
    expect(t.map((e) => e.id)).toEqual(["deal-closed-d1", "deal-d1"]);
    expect(t[0].detail).toContain("12.000");
  });

  it("marca revogação de consentimento em família própria, não como autorização", () => {
    const t = montarTimelineContato(
      base({
        consentimentos: [
          { id: "c1", finalidade: "marketing", status: "revoked", created_at: "2026-03-01T10:00:00Z", origem: "formulário" },
        ],
      }),
    );
    expect(t[0].type).toBe("consent-gap");
    expect(t[0].action).toBe("Consentimento revogado");
    expect(t[0].detail).toContain("Comunicação de marketing");
  });

  it("traduz a finalidade e cai no texto cru quando não conhece", () => {
    const t = montarTimelineContato(
      base({
        consentimentos: [
          { id: "c1", finalidade: "prospeccao", status: "granted", created_at: "2026-03-01T10:00:00Z" },
          { id: "c2", finalidade: "finalidade_nova", status: "granted", created_at: "2026-02-01T10:00:00Z" },
        ],
      }),
    );
    expect(t[0].detail).toContain("Prospecção comercial");
    expect(t[1].detail).toContain("finalidade_nova");
  });

  it("respeita o limite sem quebrar a ordem", () => {
    const consentimentos = Array.from({ length: 10 }, (_, i) => ({
      id: `c${i}`,
      finalidade: "marketing",
      status: "granted",
      created_at: `2026-03-${String(i + 1).padStart(2, "0")}T10:00:00Z`,
    }));
    const t = montarTimelineContato(base({ consentimentos }), 3);
    expect(t).toHaveLength(3);
    expect(t.map((e) => e.id)).toEqual(["consent-c9", "consent-c8", "consent-c7"]);
  });

  it("registro sem data não vira linha vazia na timeline", () => {
    // O contato real tem 3 marcos de destinatário nulos (resposta, devolução,
    // descadastro) e `criadoEm` nulo em alguns registros importados: sem esta
    // guarda a gaveta enchia de linhas "—" que não dizem nada.
    const t = montarTimelineContato(
      base({
        criadoEm: null,
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: null, bounced_at: null, unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "a" },
        ],
      }),
    );
    expect(t).toHaveLength(1);
    expect(t[0].id).toBe("recipient-sent-r1");
  });
});

describe("E100 — resumo do contato", () => {
  it("conta campanhas, aberturas e respostas", () => {
    const r = resumoDoContato(
      base({
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: null, bounced_at: null, unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "a" },
          { id: "r2", sent_at: "2026-03-02T10:00:00Z", replied_at: "2026-03-03T10:00:00Z", bounced_at: null, unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "b" },
        ],
        eventos: [
          { id: "e1", event_type: "open", occurred_at: "2026-03-01T12:00:00Z", url: null },
          { id: "e2", event_type: "open", occurred_at: "2026-03-02T12:00:00Z", url: null },
        ],
      }),
    );
    expect(r.campanhas).toBe(2);
    expect(r.aberturas).toBe(2);
    expect(r.respostas).toBe(1);
    expect(r.bloqueado).toBe(false);
    expect(r.motivoBloqueio).toBeNull();
  });

  it("bloqueia por descadastro e diz o motivo", () => {
    const r = resumoDoContato(
      base({
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: null, bounced_at: null, unsubscribed_at: "2026-03-05T10:00:00Z", first_opened_at: null, first_clicked_at: null, campaign_id: "a" },
        ],
      }),
    );
    expect(r.bloqueado).toBe(true);
    expect(r.motivoBloqueio).toBe("Pediu descadastro");
  });

  it("bloqueia por consentimento revogado quando não houve descadastro", () => {
    const r = resumoDoContato(
      base({ consentimentos: [{ id: "c1", finalidade: "marketing", status: "revoked", created_at: "2026-03-01T10:00:00Z" }] }),
    );
    expect(r.motivoBloqueio).toBe("Consentimento revogado");
  });

  it("bloqueia por e-mail devolvido", () => {
    const r = resumoDoContato(
      base({
        campanhas: [
          { id: "r1", sent_at: "2026-03-01T10:00:00Z", replied_at: null, bounced_at: "2026-03-01T11:00:00Z", unsubscribed_at: null, first_opened_at: null, first_clicked_at: null, campaign_id: "a" },
        ],
      }),
    );
    expect(r.motivoBloqueio).toBe("E-mail devolveu");
  });

  it("contato sem histórico não fica bloqueado", () => {
    const r = resumoDoContato(base());
    expect(r).toEqual({ campanhas: 0, aberturas: 0, respostas: 0, bloqueado: false, motivoBloqueio: null });
  });
});

// --- Casos vindos da PR #778 (linha do tempo do contato) ---
const vazio: FonteTimelineContato = {
  campanhas: [],
=======
import { describe, expect, it } from "vitest";
import {
  CONSENTIMENTO_LABEL,
  cortaTexto,
  montarTimelineDoContato,
  ultimoContato,
  type FonteTimelineContato,
} from "@/lib/contactTimeline";

const vazio: FonteTimelineContato = {
>>>>>>> refs/tmp/pr825
  eventos: [],
  negocios: [],
  atividades: [],
  consentimentos: [],
  criadoEm: null,
};

<<<<<<< HEAD
describe("montarTimelineContato", () => {
  it("ordena da fonte mais recente para a mais antiga", () => {
    const timeline = montarTimelineContato({
=======
describe("montarTimelineDoContato", () => {
  it("ordena da fonte mais recente para a mais antiga", () => {
    const timeline = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      criadoEm: "2025-01-10T10:00:00Z",
      eventos: [
        {
          id: "e2",
          event_type: "reply",
          occurred_at: "2025-03-02T10:00:00Z",
          url: null,
        },
        {
          id: "e1",
          event_type: "sent",
          occurred_at: "2025-02-01T10:00:00Z",
          url: null,
        },
      ],
      consentimentos: [
        {
          id: "c1",
          finalidade: "marketing_email",
          status: "concedido",
          created_at: "2025-01-20T10:00:00Z",
        },
      ],
    });

    expect(timeline.map((e) => e.id)).toEqual([
      "event-e2",
      "event-e1",
      "consent-c1",
<<<<<<< HEAD
      "created",
=======
      "contato-criado",
>>>>>>> refs/tmp/pr825
    ]);
  });

  it("rotula evento de campanha e junta nome da campanha ao detalhe", () => {
<<<<<<< HEAD
    const [evento] = montarTimelineContato({
=======
    const [evento] = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      eventos: [
        {
          id: "e1",
          event_type: "click",
          occurred_at: "2025-02-01T10:00:00Z",
          url: "https://promo.example/landing",
          campanha: "Black Friday",
        },
      ],
    });

    expect(evento.action).toBe("Link clicado");
    expect(evento.type).toBe("engagement");
    expect(evento.detail).toBe("Black Friday · https://promo.example/landing");
  });

  it("mantém evento desconhecido de campanha com o nome cru", () => {
<<<<<<< HEAD
    const [evento] = montarTimelineContato({
=======
    const [evento] = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      eventos: [
        {
          id: "x",
          event_type: "spam_report",
          occurred_at: "2025-02-01T10:00:00Z",
          url: null,
        },
      ],
    });

    expect(evento.action).toBe("Evento de campanha: spam_report");
    expect(evento.type).toBe("outreach");
<<<<<<< HEAD
    expect(evento.detail).toBe("Campanha de e-mail");
  });

  it("mostra atividade do negócio com o rótulo do toque e o nome do negócio", () => {
    const timeline = montarTimelineContato({
=======
    expect(evento.detail).toBe("");
  });

  it("mostra atividade do negócio com o rótulo do toque e o nome do negócio", () => {
    const timeline = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      negocios: [
        {
          id: "d1",
          title: "Kit personalizado",
          created_at: "2025-02-01T10:00:00Z",
        },
      ],
      atividades: [
        {
          id: "a1",
          title: null,
          content: "Respondeu no LinkedIn pedindo o catálogo",
          type: "linkedin",
          created_at: "2025-02-05T10:00:00Z",
<<<<<<< HEAD
  
=======
          deal_id: "d1",
>>>>>>> refs/tmp/pr825
        },
      ],
    });

    const toque = timeline.find((e) => e.id === "activity-a1");
    expect(toque?.action).toBe("Toque no LinkedIn");
<<<<<<< HEAD
    expect(toque?.detail).toBe("Respondeu no LinkedIn pedindo o catálogo");
    expect(timeline.find((e) => e.id === "deal-d1")?.action).toBe(
      "Negócio aberto: Kit personalizado",
=======
    expect(toque?.detail).toBe(
      "Kit personalizado · Respondeu no LinkedIn pedindo o catálogo",
    );
    expect(timeline.find((e) => e.id === "deal-d1")?.action).toBe(
      "Negócio aberto",
>>>>>>> refs/tmp/pr825
    );
  });

  it("registra o fechamento do negócio separado da abertura", () => {
<<<<<<< HEAD
    const timeline = montarTimelineContato({
=======
    const timeline = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      negocios: [
        {
          id: "d1",
          title: "Brindes de fim de ano",
          created_at: "2025-02-01T10:00:00Z",
          closed_at: "2025-03-01T10:00:00Z",
        },
      ],
    });

<<<<<<< HEAD
    expect(timeline.map((e) => e.id)).toEqual(["deal-closed-d1", "deal-d1"]);
    expect(timeline[0].action).toBe("Negócio fechado: Brindes de fim de ano");
  });

  it("traduz consentimento concedido e revogado por finalidade", () => {
    const timeline = montarTimelineContato({
=======
    expect(timeline.map((e) => e.id)).toEqual(["deal-fechado-d1", "deal-d1"]);
    expect(timeline[0].action).toBe("Negócio fechado");
  });

  it("traduz consentimento concedido e revogado por finalidade", () => {
    const timeline = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      consentimentos: [
        {
          id: "c2",
          finalidade: "marketing_email",
          status: "revogado",
          created_at: "2025-03-01T10:00:00Z",
        },
        {
          id: "c1",
          finalidade: "enriquecimento",
          status: "concedido",
          created_at: "2025-02-01T10:00:00Z",
        },
      ],
    });

    expect(timeline[0]).toMatchObject({
      action: "Consentimento revogado",
<<<<<<< HEAD
      type: "consent-gap",
    });
    expect(timeline[0].detail).toBe(FINALIDADE_CONSENTIMENTO.marketing_email);
=======
      type: "compliance",
    });
    expect(timeline[0].detail).toBe(CONSENTIMENTO_LABEL.marketing_email);
>>>>>>> refs/tmp/pr825
    expect(timeline[1].action).toBe("Consentimento concedido");
    expect(timeline[1].detail).toBe("Enriquecimento de dados");
  });

  it("não quebra quando a data é inválida: cai para o fim com traço", () => {
<<<<<<< HEAD
    const timeline = montarTimelineContato({
=======
    const timeline = montarTimelineDoContato({
>>>>>>> refs/tmp/pr825
      ...vazio,
      criadoEm: "2025-01-10T10:00:00Z",
      consentimentos: [
        {
          id: "c1",
          finalidade: "analytics",
          status: "concedido",
          created_at: "data-quebrada",
        },
      ],
    });

    expect(timeline[timeline.length - 1]).toMatchObject({
      id: "consent-c1",
      date: "—",
    });
  });

  it("respeita o limite de itens", () => {
    const eventos = Array.from({ length: 10 }, (_, i) => ({
      id: `e${i}`,
      event_type: "open",
      occurred_at: `2025-02-${String(i + 1).padStart(2, "0")}T10:00:00Z`,
      url: null,
    }));

<<<<<<< HEAD
    expect(montarTimelineContato({ ...vazio, eventos }, 3)).toHaveLength(3);
  });

  it("devolve lista vazia quando o contato não teve nenhum evento", () => {
    expect(montarTimelineContato(vazio)).toEqual([]);
=======
    expect(montarTimelineDoContato({ ...vazio, eventos }, 3)).toHaveLength(3);
  });

  it("devolve lista vazia quando o contato não teve nenhum evento", () => {
    expect(montarTimelineDoContato(vazio)).toEqual([]);
  });
});

describe("ultimoContato", () => {
  it("devolve o toque mais recente entre outreach e engagement", () => {
    const timeline = montarTimelineDoContato({
      ...vazio,
      eventos: [
        {
          id: "e1",
          event_type: "open",
          occurred_at: "2025-02-01T10:00:00Z",
          url: null,
        },
        {
          id: "e2",
          event_type: "sent",
          occurred_at: "2025-03-01T10:00:00Z",
          url: null,
        },
      ],
    });

    expect(ultimoContato(timeline)?.id).toBe("event-e2");
  });

  it("devolve null quando só houve cadastro", () => {
    const timeline = montarTimelineDoContato({
      ...vazio,
      criadoEm: "2025-01-10T10:00:00Z",
    });
    expect(ultimoContato(timeline)).toBeNull();
>>>>>>> refs/tmp/pr825
  });
});

describe("cortaTexto", () => {
  it("colapsa espaços e limita o tamanho", () => {
    expect(cortaTexto("  a   b  ", 10)).toBe("a b");
    expect(cortaTexto("abcdefghij", 5)).toBe("abcd…");
    expect(cortaTexto(null)).toBe("");
<<<<<<< HEAD
    expect(cortaTexto(undefined, 3)).toBe("");
=======
>>>>>>> refs/tmp/pr825
  });
});

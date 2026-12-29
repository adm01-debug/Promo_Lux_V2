import { describe, expect, it } from "vitest";
import {
  CONSENTIMENTO_LABEL,
  cortaTexto,
  montarTimelineDoContato,
  ultimoContato,
  type FonteTimelineContato,
} from "@/lib/contactTimeline";

const vazio: FonteTimelineContato = {
  eventos: [],
  negocios: [],
  atividades: [],
  consentimentos: [],
  criadoEm: null,
};

describe("montarTimelineDoContato", () => {
  it("ordena da fonte mais recente para a mais antiga", () => {
    const timeline = montarTimelineDoContato({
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
      "contato-criado",
    ]);
  });

  it("rotula evento de campanha e junta nome da campanha ao detalhe", () => {
    const [evento] = montarTimelineDoContato({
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
    const [evento] = montarTimelineDoContato({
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
    expect(evento.detail).toBe("");
  });

  it("mostra atividade do negócio com o rótulo do toque e o nome do negócio", () => {
    const timeline = montarTimelineDoContato({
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
          deal_id: "d1",
        },
      ],
    });

    const toque = timeline.find((e) => e.id === "activity-a1");
    expect(toque?.action).toBe("Toque no LinkedIn");
    expect(toque?.detail).toBe(
      "Kit personalizado · Respondeu no LinkedIn pedindo o catálogo",
    );
    expect(timeline.find((e) => e.id === "deal-d1")?.action).toBe(
      "Negócio aberto",
    );
  });

  it("registra o fechamento do negócio separado da abertura", () => {
    const timeline = montarTimelineDoContato({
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

    expect(timeline.map((e) => e.id)).toEqual(["deal-fechado-d1", "deal-d1"]);
    expect(timeline[0].action).toBe("Negócio fechado");
  });

  it("traduz consentimento concedido e revogado por finalidade", () => {
    const timeline = montarTimelineDoContato({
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
      type: "compliance",
    });
    expect(timeline[0].detail).toBe(CONSENTIMENTO_LABEL.marketing_email);
    expect(timeline[1].action).toBe("Consentimento concedido");
    expect(timeline[1].detail).toBe("Enriquecimento de dados");
  });

  it("não quebra quando a data é inválida: cai para o fim com traço", () => {
    const timeline = montarTimelineDoContato({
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
  });
});

describe("cortaTexto", () => {
  it("colapsa espaços e limita o tamanho", () => {
    expect(cortaTexto("  a   b  ", 10)).toBe("a b");
    expect(cortaTexto("abcdefghij", 5)).toBe("abcd…");
    expect(cortaTexto(null)).toBe("");
  });
});

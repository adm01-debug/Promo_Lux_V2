import { describe, expect, it } from "vitest";
import { montarTimelineDoContato, type FonteTimelineContato } from "@/lib/contactTimeline";

const VAZIO: FonteTimelineContato = {
  envios: [],
  eventos: [],
  negocios: [],
  atividades: [],
  consentimentos: [],
};

describe("montarTimelineDoContato", () => {
  it("junta envio, evento de campanha e negócio na ordem da mais recente para a mais antiga", () => {
    const timeline = montarTimelineDoContato({
      ...VAZIO,
      envios: [{ id: "r1", campaign_id: "c1", sent_at: "2026-01-01T10:00:00Z", campanha: "Prospecção Q1" }],
      eventos: [
        { id: "e1", recipient_id: "r1", event_type: "click", occurred_at: "2026-01-02T10:00:00Z", url: "https://x.com/a", campanha: "Prospecção Q1" },
      ],
      negocios: [{ id: "d1", title: "Kit brindes", created_at: "2026-01-03T10:00:00Z" }],
    });

    expect(timeline.map((t) => t.id)).toEqual(["negocio-contato-d1", "evento-contato-e1", "envio-r1"]);
    expect(timeline[1].action).toBe("Link clicado");
    expect(timeline[1].detail).toContain("Prospecção Q1");
    expect(timeline[2].action).toBe("Campanha enviada: Prospecção Q1");
  });

  it("rotula atividade do CRM pelo tipo gravado e usa o conteúdo como detalhe", () => {
    const [entrada] = montarTimelineDoContato({
      ...VAZIO,
      atividades: [
        { id: "a1", title: "Retorno da proposta", content: "Pediu desconto de 5%", type: "call", created_at: "2026-01-04T10:00:00Z" },
      ],
    });
    expect(entrada.action).toBe("Ligação: Retorno da proposta");
    expect(entrada.detail).toBe("Pediu desconto de 5%");
  });

  it("mostra o consentimento revogado com a finalidade legível", () => {
    const [entrada] = montarTimelineDoContato({
      ...VAZIO,
      consentimentos: [
        { id: "c1", finalidade: "marketing_email", status: "revogado", base_legal: "consentimento", origem: "descadastro", created_at: "2026-01-05T10:00:00Z" },
      ],
    });
    expect(entrada.action).toBe("Consentimento revogado: E-mail marketing");
    expect(entrada.detail).toContain("Descadastro");
  });

  it("trata data inválida sem quebrar a ordem e respeita o limite", () => {
    const timeline = montarTimelineDoContato(
      {
        ...VAZIO,
        envios: [
          { id: "r1", campaign_id: null, sent_at: "data-ruim", campanha: null },
          { id: "r2", campaign_id: null, sent_at: "2026-01-06T10:00:00Z", campanha: null },
        ],
      },
      1,
    );
    expect(timeline).toHaveLength(1);
    expect(timeline[0].id).toBe("envio-r2");
  });

  it("registra abertura e fechamento do mesmo negócio, com o valor no desfecho", () => {
    const timeline = montarTimelineDoContato({
      ...VAZIO,
      negocios: [
        {
          id: "d1",
          title: "Canecas",
          created_at: "2026-01-01T10:00:00Z",
          closed_at: "2026-01-20T10:00:00Z",
          valor: 5000,
          moeda: "BRL",
        },
      ],
    });
    expect(timeline.map((t) => t.action)).toEqual(["Negócio fechado: Canecas", "Negócio aberto: Canecas"]);
    expect(timeline[0].detail).toContain("5");
  });
});

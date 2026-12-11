import { describe, expect, it } from "vitest";
import { montarTimeline, type FonteTimeline } from "@/lib/companyTimeline";

const vazio: FonteTimeline = {
  sinais: [], negocios: [], atividades: [], tarefas: [], eventos: [],
  criadaEm: null, enriquecida: false, contatos: 0,
};

describe("montarTimeline", () => {
  it("traduz os eventos de campanha e separa engajamento de envio", () => {
    const r = montarTimeline({
      ...vazio,
      eventos: [
        { id: "e1", event_type: "sent", occurred_at: "2026-12-01T10:00:00Z", url: null },
        { id: "e2", event_type: "open", occurred_at: "2026-12-01T11:00:00Z", url: null },
        { id: "e3", event_type: "click", occurred_at: "2026-12-01T12:00:00Z", url: "https://x.test/p" },
      ],
    });
    expect(r.map((e) => e.action)).toEqual(["Link clicado", "E-mail aberto", "E-mail enviado"]);
    expect(r[0].type).toBe("engagement");
    expect(r[2].type).toBe("outreach");
  });

  it("ordena da mais recente para a mais antiga misturando fontes", () => {
    const r = montarTimeline({
      ...vazio,
      criadaEm: "2026-01-01T00:00:00Z",
      negocios: [{ id: "d1", title: "Compra de brindes", created_at: "2026-06-01T00:00:00Z" }],
      atividades: [{ id: "a1", title: "Ligação", content: "falou com o comprador", type: "call", created_at: "2026-07-01T00:00:00Z" }],
    });
    expect(r[0].action).toBe("Ligação");
    expect(r[1].action).toBe("Negócio aberto: Compra de brindes");
    expect(r[2].action).toBe("Empresa adicionada");
  });

  it("marca tarefa concluída e usa due_at quando existe", () => {
    const r = montarTimeline({
      ...vazio,
      tarefas: [{ id: "t1", title: "Enviar proposta", description: null, due_at: "2026-12-05T12:00:00Z", completed: true, created_at: "2026-12-01T00:00:00Z" }],
    });
    expect(r[0].action).toBe("Tarefa concluída: Enviar proposta");
    expect(r[0].detail).toBe("Concluída");
  });

  it("corta em 60 eventos por padrão", () => {
    const eventos = Array.from({ length: 70 }, (_, i) => ({
      id: `e${i}`, event_type: "open", occurred_at: `2026-12-01T10:${String(i % 60).padStart(2, "0")}:00Z`, url: null,
    }));
    expect(montarTimeline({ ...vazio, eventos })).toHaveLength(60);
  });

  it("data invalida vai para o fim em vez de quebrar a ordem", () => {
    const r = montarTimeline({
      ...vazio,
      sinais: [{ id: "s1", signal: "sem data", details: null, type: null, created_at: "nao-e-data" }],
      criadaEm: "2026-01-01T00:00:00Z",
    });
    expect(r[0].action).toBe("Empresa adicionada");
    expect(r[1].date).toBe("—");
  });
});

import { describe, expect, it } from "vitest";
import { montarTimeline, type FonteTimeline } from "@/lib/companyTimeline";

const vazio: FonteTimeline = {
  sinais: [], negocios: [], atividades: [], tarefas: [], eventos: [],
  scores: [], nps: [], ciclo: { estagio: null, em: null },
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

  it("separa os trechos do detalhe com ponto médio", () => {
    const r = montarTimeline({
      ...vazio,
      eventos: [
        { id: "e1", event_type: "click", occurred_at: "2026-12-01T12:00:00Z", url: "https://x.test/p", campanha: "Natal", etapa: "Passo 1" },
      ],
      negocios: [{ id: "d1", title: "Brindes", created_at: "2026-06-01T00:00:00Z", closed_at: "2026-06-02T00:00:00Z", valor: 1000, moeda: "BRL" }],
    });
    expect(r[0].detail).toBe("Natal · Passo 1 · https://x.test/p");
    expect(r[1].detail).toMatch(/^Desfecho registrado no CRM · R\$/);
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

  it("mostra a variação de score com a origem do recálculo", () => {
    const r = montarTimeline({
      ...vazio,
      scores: [
        { id: "h1", score_anterior: 40, score_novo: 72, origem: "engajamento", created_at: "2026-12-02T00:00:00Z" },
        { id: "h2", score_anterior: null, score_novo: 40, origem: "cadastro", created_at: "2026-11-20T00:00:00Z" },
      ],
    });
    expect(r[0].action).toBe("Score 40 → 72");
    expect(r[0].type).toBe("qualification");
    expect(r[0].detail).toBe("Recalculado por engajamento");
    expect(r[1].action).toBe("Score — → 40");
  });

  it("traz a resposta de NPS com comentário e usa o responded_at", () => {
    const r = montarTimeline({
      ...vazio,
      nps: [
        { id: "n1", score: 9, comment: "Atendimento rápido", responded_at: "2026-12-03T00:00:00Z" },
        { id: "n2", score: 7, comment: null, responded_at: "2026-12-01T00:00:00Z" },
      ],
    });
    expect(r[0].action).toBe("NPS 9");
    expect(r[0].type).toBe("engagement");
    expect(r[0].detail).toBe("Atendimento rápido");
    expect(r[1].detail).toBe("Resposta de satisfação");
    expect(r[1].date).not.toBe("—");
  });

  it("registra a mudança de estágio de ciclo de vida", () => {
    const r = montarTimeline({
      ...vazio,
      ciclo: { estagio: "cliente", em: "2026-12-04T00:00:00Z" },
    });
    expect(r).toHaveLength(1);
    expect(r[0].action).toBe("Estágio de ciclo de vida: cliente");
    expect(r[0].detail).toBe("Classificação automática da conta");
  });

  it("não inventa evento de ciclo sem data", () => {
    expect(montarTimeline({ ...vazio, ciclo: { estagio: "cliente", em: null } })).toHaveLength(0);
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

describe("montarTimeline ? desfecho e origem", () => {
  it("mostra o negocio fechado quando existe closed_at", () => {
    const r = montarTimeline({
      ...vazio,
      criadaEm: null,
      negocios: [
        { id: "n1", title: "Kit 500", created_at: "2026-01-10T10:00:00Z" },
        {
          id: "n2",
          title: "Kit 500",
          created_at: "2026-01-05T10:00:00Z",
          closed_at: "2026-02-01T10:00:00Z",
          valor: 12000,
          moeda: "BRL",
        },
      ],
    });
    const fechado = r.find((e) => e.id === "deal-closed-n2");
    expect(fechado).toBeDefined();
    expect(fechado?.action).toContain("fechado");
    expect(r.find((e) => e.id === "deal-closed-n1")).toBeUndefined();
  });

  it("diz de qual campanha veio o evento", () => {
    const r = montarTimeline({
      ...vazio,
      eventos: [{ id: "e1", event_type: "click", occurred_at: "2026-01-10T10:00:00Z", url: null, campanha: "Black Friday" }],
    });
    expect(r[0].detail).toContain("Black Friday");
  });
});

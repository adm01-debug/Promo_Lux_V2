import { describe, expect, it } from "vitest";
import {
  CATEGORIAS_POR_ETAPA,
  DEMO_TEMPLATES,
  faixaDaEtapa,
  recomendarConteudo,
  type ContentCandidate,
} from "@/lib/contentRecommendation";

const candidato = (over: Partial<ContentCandidate>): ContentCandidate => ({
  id: over.id ?? "t",
  name: over.name ?? "Template",
  category: over.category ?? "geral",
  subject: over.subject ?? null,
  usage_count: over.usage_count ?? 0,
  last_used_at: over.last_used_at ?? null,
});

describe("faixaDaEtapa", () => {
  it("usa o estado terminal da etapa antes da probabilidade", () => {
    expect(faixaDaEtapa({ stageKind: "won", stageProbability: 0 })).toBe("ganho");
    expect(faixaDaEtapa({ stageKind: "lost", stageProbability: 100 })).toBe("perdido");
  });

  it("fatia o funil aberto pela probabilidade", () => {
    expect(faixaDaEtapa({ stageKind: "open", stageProbability: 10 })).toBe("abertura");
    expect(faixaDaEtapa({ stageKind: "open", stageProbability: 40 })).toBe("qualificacao");
    expect(faixaDaEtapa({ stageKind: "open", stageProbability: 60 })).toBe("proposta");
    expect(faixaDaEtapa({ stageKind: "open", stageProbability: 90 })).toBe("fechamento");
  });

  it("trata probabilidade ausente como abertura", () => {
    expect(faixaDaEtapa({ stageKind: "open", stageProbability: Number.NaN })).toBe("abertura");
  });
});

describe("recomendarConteudo", () => {
  const alvo = {
    stageKind: "open" as const,
    stageProbability: 60,
    value: 50000,
    priority: "high",
    tags: [] as string[],
  };

  it("coloca a categoria da etapa no topo", () => {
    const r = recomendarConteudo(alvo, [
      candidato({ id: "a", name: "Proposta", category: "proposta" }),
      candidato({ id: "b", name: "Prospecção", category: "prospeccao" }),
    ]);
    expect(r[0].template.id).toBe("a");
    expect(CATEGORIAS_POR_ETAPA.proposta).toContain("proposta");
  });

  it("descarta o que não pontuou e respeita o limite", () => {
    const r = recomendarConteudo(
      alvo,
      [
        candidato({ id: "a", category: "proposta" }),
        candidato({ id: "b", category: "reuniao" }),
        candidato({ id: "c", category: "proposta", usage_count: 30 }),
        candidato({ id: "d", category: "fora-do-mapa" }),
      ],
      2,
    );
    expect(r).toHaveLength(2);
    expect(r.map((x) => x.template.id)).not.toContain("d");
    expect(r[0].template.id).toBe("c");
  });

  it("dá motivo legível para cada recomendação", () => {
    const r = recomendarConteudo(alvo, [candidato({ id: "a", category: "proposta", subject: "Oi" })]);
    expect(r[0].reasons.length).toBeGreaterThan(1);
    expect(r[0].reasons.join(" ")).toContain("etapa proposta");
  });

  it("negócio perdido é empurrado para reativação", () => {
    const r = recomendarConteudo(
      { ...alvo, stageKind: "lost", stageProbability: 0 },
      [
        candidato({ id: "a", category: "proposta" }),
        candidato({ id: "b", category: "reativacao" }),
      ],
    );
    expect(r[0].template.id).toBe("b");
  });

  it("considera o setor da empresa quando informado", () => {
    const r = recomendarConteudo(
      { ...alvo, stageProbability: 10, companySector: "tecnologia" },
      [candidato({ id: "a", category: "proposta" })],
    );
    expect(r[0].reasons.join(" ")).toContain("setor tecnologia");
  });

  it("aceita os templates de demonstração sem quebrar", () => {
    expect(recomendarConteudo(alvo, DEMO_TEMPLATES).length).toBeGreaterThan(0);
  });
});

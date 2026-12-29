import { describe, expect, it } from "vitest";
import {
  calcularAtribuicao,
  calcularAtribuicaoPorCanal,
  canalDaAtividade,
  canalDaMensagem,
  type NegocioFechado,
  type Toque,
  type ToqueDeCampanha,
} from "../attribution";

const toque = (companyId: string, campaignId: string, em: string, campanha = campaignId): ToqueDeCampanha => ({
  companyId,
  campaignId,
  campanha,
  em,
});

const negocio = (id: string, companyId: string, valor: number, fechadoEm: string): NegocioFechado => ({
  id,
  companyId,
  valor,
  fechadoEm,
});

describe("calcularAtribuicao", () => {
  it("primeiro toque credita a campanha mais antiga antes do fechamento", () => {
    const r = calcularAtribuicao(
      [toque("c1", "camp-a", "2026-01-10T10:00:00Z"), toque("c1", "camp-b", "2026-02-10T10:00:00Z")],
      [negocio("d1", "c1", 1000, "2026-03-01T00:00:00Z")],
      "primeiro",
    );
    expect(r.campanhas).toHaveLength(1);
    expect(r.campanhas[0].campaignId).toBe("camp-a");
    expect(r.campanhas[0].receita).toBe(1000);
    expect(r.receitaAtribuida).toBe(1000);
    expect(r.receitaSemAtribuicao).toBe(0);
  });

  it("ultimo toque credita a campanha mais recente antes do fechamento", () => {
    const r = calcularAtribuicao(
      [toque("c1", "camp-a", "2026-01-10T10:00:00Z"), toque("c1", "camp-b", "2026-02-10T10:00:00Z")],
      [negocio("d1", "c1", 1000, "2026-03-01T00:00:00Z")],
    );
    expect(r.campanhas.map((c) => c.campaignId)).toEqual(["camp-b"]);
    expect(r.campanhas[0].receita).toBe(1000);
  });

  it("toque posterior ao fechamento nao conta", () => {
    const r = calcularAtribuicao(
      [toque("c1", "camp-a", "2026-01-10T10:00:00Z"), toque("c1", "camp-tarde", "2026-04-10T10:00:00Z")],
      [negocio("d1", "c1", 500, "2026-03-01T00:00:00Z")],
    );
    expect(r.campanhas.map((c) => c.campaignId)).toEqual(["camp-a"]);
    expect(r.receitaAtribuida).toBe(500);
  });

  it("modelo linear divide a receita entre as campanhas da empresa", () => {
    const r = calcularAtribuicao(
      [toque("c1", "camp-a", "2026-01-10T10:00:00Z"), toque("c1", "camp-b", "2026-02-10T10:00:00Z")],
      [negocio("d1", "c1", 900, "2026-03-01T00:00:00Z")],
      "linear",
    );
    expect(r.campanhas).toHaveLength(2);
    expect(r.campanhas.map((c) => c.receita).sort()).toEqual([450, 450]);
    expect(r.campanhas.reduce((s, c) => s + c.participacao, 0)).toBeCloseTo(100, 6);
  });

  it("negocio de empresa sem toque fica sem atribuicao", () => {
    const r = calcularAtribuicao(
      [toque("c1", "camp-a", "2026-01-10T10:00:00Z")],
      [negocio("d1", "c1", 1000, "2026-03-01T00:00:00Z"), negocio("d2", "c9", 3000, "2026-02-01T00:00:00Z")],
    );
    expect(r.receitaTotal).toBe(4000);
    expect(r.receitaAtribuida).toBe(1000);
    expect(r.receitaSemAtribuicao).toBe(3000);
    expect(r.negociosSemAtribuicao).toBe(1);
    expect(r.campanhas[0].participacao).toBeCloseTo(100, 6);
  });

  it("ignora negocios sem valor positivo ou sem data valida", () => {
    const r = calcularAtribuicao(
      [toque("c1", "camp-a", "2026-01-10T10:00:00Z")],
      [
        negocio("d1", "c1", 0, "2026-03-01T00:00:00Z"),
        negocio("d2", "c1", Number.NaN, "2026-03-01T00:00:00Z"),
        negocio("d3", "c1", 250, "data-invalida"),
        negocio("d4", "c1", 400, "2026-03-05T00:00:00Z"),
      ],
    );
    expect(r.receitaTotal).toBe(400);
    expect(r.campanhas[0].negocios).toBe(1);
  });

  it("conta toques e negocios distintos por campanha", () => {
    const r = calcularAtribuicao(
      [
        toque("c1", "camp-a", "2026-01-10T10:00:00Z", "Boas-vindas"),
        toque("c1", "camp-a", "2026-01-20T10:00:00Z", "Boas-vindas"),
        toque("c2", "camp-a", "2026-01-15T10:00:00Z", "Boas-vindas"),
      ],
      [
        negocio("d1", "c1", 1000, "2026-03-01T00:00:00Z"),
        negocio("d2", "c2", 500, "2026-03-01T00:00:00Z"),
      ],
    );
    expect(r.campanhas[0].toques).toBe(3);
    expect(r.campanhas[0].negocios).toBe(2);
    expect(r.campanhas[0].campanha).toBe("Boas-vindas");
    expect(r.campanhas[0].receita).toBe(1500);
  });

  it("sem toques nao divide por zero", () => {
    const r = calcularAtribuicao([], [negocio("d1", "c1", 700, "2026-03-01T00:00:00Z")], "linear");
    expect(r.campanhas).toEqual([]);
    expect(r.receitaAtribuida).toBe(0);
    expect(r.receitaSemAtribuicao).toBe(700);
  });
});
const toqueDeCanal = (companyId: string, canal: Toque["canal"], em: string): Toque => ({
  companyId,
  origemId: `${companyId}-${canal}-${em}`,
  nome: canal,
  em,
  canal,
});

const negocioDoCanal = (id: string, companyId: string, valor: number, fechadoEm: string): NegocioFechado => ({
  id,
  companyId,
  valor,
  fechadoEm,
});

describe("E104 — atribuição por canal", () => {
  it("credita a reunião mais recente antes do fechamento no modelo ultimo", () => {
    const r = calcularAtribuicaoPorCanal(
      [
        toqueDeCanal("e1", "ligacao", "2026-11-01T10:00:00Z"),
        toqueDeCanal("e1", "reuniao", "2026-11-20T10:00:00Z"),
      ],
      [negocioDoCanal("d1", "e1", 1000, "2026-11-25T00:00:00Z")],
      "ultimo",
    );
    expect(r.canais![0].canal).toBe("reuniao");
    expect(r.canais![0].receita).toBe(1000);
    expect(r.receitaSemAtribuicao).toBe(0);
  });

  it("credita o LinkedIn no modelo primeiro", () => {
    const r = calcularAtribuicaoPorCanal(
      [
        toqueDeCanal("e2", "linkedin", "2026-11-02T10:00:00Z"),
        toqueDeCanal("e2", "mensagem", "2026-11-10T10:00:00Z"),
      ],
      [negocioDoCanal("d2", "e2", 500, "2026-11-15T00:00:00Z")],
      "primeiro",
    );
    expect(r.canais ?? []).toHaveLength(1);
    expect(r.canais![0].canal).toBe("linkedin");
  });

  it("divide a receita entre os canais no modelo linear", () => {
    const r = calcularAtribuicaoPorCanal(
      [
        toqueDeCanal("e3", "ligacao", "2026-11-02T10:00:00Z"),
        toqueDeCanal("e3", "ligacao", "2026-11-03T10:00:00Z"),
        toqueDeCanal("e3", "reuniao", "2026-11-04T10:00:00Z"),
      ],
      [negocioDoCanal("d3", "e3", 900, "2026-11-10T00:00:00Z")],
      "linear",
    );
    expect(r.canais ?? []).toHaveLength(2);
    const ligacao = (r.canais ?? []).find((c) => c.canal === "ligacao")!;
    expect(ligacao.receita).toBe(450);
    expect(ligacao.toques).toBe(2);
  });

  it("ignora toque posterior ao fechamento e mantém receita sem atribuição", () => {
    const r = calcularAtribuicaoPorCanal(
      [toqueDeCanal("e4", "reuniao", "2026-12-01T10:00:00Z")],
      [
        negocioDoCanal("d4", "e4", 700, "2026-11-20T00:00:00Z"),
        negocioDoCanal("d5", "e9", 300, "2026-11-20T00:00:00Z"),
      ],
      "ultimo",
    );
    expect(r.canais ?? []).toHaveLength(0);
    expect(r.receitaSemAtribuicao).toBe(1000);
    expect(r.negociosSemAtribuicao).toBe(2);
  });

  it("mapeia tipo de atividade e canal de mensagem", () => {
    expect(canalDaAtividade("call")).toBe("ligacao");
    expect(canalDaAtividade("meeting")).toBe("reuniao");
    expect(canalDaAtividade("linkedin")).toBe("linkedin");
    expect(canalDaAtividade("note")).toBeNull();
    expect(canalDaMensagem("WhatsApp")).toBe("mensagem");
    expect(canalDaMensagem("sms")).toBe("mensagem");
    expect(canalDaMensagem("email")).toBe("campanha");
    expect(canalDaMensagem(null)).toBeNull();
  });
});

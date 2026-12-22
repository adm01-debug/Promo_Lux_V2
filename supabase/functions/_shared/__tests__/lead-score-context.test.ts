import { describe, expect, it } from "vitest";
import { montarContextoDeLead } from "../lead-score-context.ts";

// Colunas reais de `stakeholders` em producao: full_name (NOT NULL), role,
// department, seniority, email, phone, linkedin_url, last_contacted_at,
// confidence_score, company_id. Nao existem `name` nem `company_name`.
const contato = {
  id: "sh-1",
  full_name: "Maria Souza",
  role: "Diretora de Compras",
  department: "Suprimentos",
  seniority: "director",
  email: "maria@acme.com",
  phone: null,
  linkedin_url: "https://linkedin.com/in/maria",
  last_contacted_at: "2026-12-01T12:00:00.000Z",
  confidence_score: 80,
  company_id: "co-1",
  organization_id: "org-1",
};

describe("contexto do lead score por IA", () => {
  it("manda nome e empresa preenchidos", () => {
    const ctx = montarContextoDeLead({
      contato,
      nomeDaEmpresa: "Acme Brindes",
    });
    expect(ctx.stakeholder.nome).toBe("Maria Souza");
    expect(ctx.stakeholder.empresa).toBe("Acme Brindes");
    expect(ctx.stakeholder.cargo).toBe("Diretora de Compras");
    expect(ctx.stakeholder.departamento).toBe("Suprimentos");
  });

  it("nunca manda undefined nos campos do contato", () => {
    const ctx = montarContextoDeLead({ contato: { full_name: "Sem Dados" } });
    const campos = Object.values(ctx.stakeholder);
    expect(campos.some((v) => v === undefined)).toBe(false);
    expect(ctx.stakeholder.empresa).toBe("");
  });

  it("deriva os indicadores de contato do que existe", () => {
    const ctx = montarContextoDeLead({ contato });
    expect(ctx.stakeholder.tem_email).toBe(true);
    expect(ctx.stakeholder.tem_telefone).toBe(false);
    expect(ctx.stakeholder.tem_linkedin).toBe(true);
  });

  it("traduz sinais e negocios para o formato do prompt", () => {
    const ctx = montarContextoDeLead({
      contato,
      nomeDaEmpresa: "Acme",
      sinais: [
        {
          type: "website_visit",
          signal: "visitou preco",
          strength: "high",
          details: "3x",
          created_at: "2026-12-10",
        },
      ],
      deals: [
        { title: "Kit fim de ano", value: 25000, updated_at: "2026-12-11" },
      ],
    });
    expect(ctx.intent_signals_30d).toEqual([
      {
        tipo: "website_visit",
        sinal: "visitou preco",
        forca: "high",
        detalhes: "3x",
        data: "2026-12-10",
      },
    ]);
    expect(ctx.deals_ativos).toEqual([
      { titulo: "Kit fim de ano", valor: 25000, atualizado_em: "2026-12-11" },
    ]);
  });

  it("listas vazias quando nao ha sinal nem negocio", () => {
    const ctx = montarContextoDeLead({ contato });
    expect(ctx.intent_signals_30d).toEqual([]);
    expect(ctx.deals_ativos).toEqual([]);
  });
});

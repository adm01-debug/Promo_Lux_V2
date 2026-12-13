import { describe, it, expect } from "vitest";
import { mensagemDeErroDeEtapa } from "@/lib/deal-stage-erros";

describe("mensagemDeErroDeEtapa", () => {
  it("traduz a violacao do indice unico de nome em mensagem de negocio", () => {
    const erro = new Error(
      'duplicate key value violates unique constraint "deal_stages_org_nome_uk"',
    );
    expect(mensagemDeErroDeEtapa(erro)).toBe(
      "Já existe um estágio com esse nome no funil desta organização.",
    );
  });

  it("mantem a mensagem original para qualquer outra falha", () => {
    expect(mensagemDeErroDeEtapa(new Error("permission denied for table deal_stages"))).toBe(
      "permission denied for table deal_stages",
    );
  });

  it("explica a recusa de remover estagio que ainda tem negocios", () => {
    const erro = new Error('update or delete on table "deal_stages" violates foreign key constraint "deals_stage_id_fkey"');
    expect(mensagemDeErroDeEtapa(erro)).toBe(
      "Este estágio ainda tem negócios. Mova-os para outro estágio antes de remover.",
    );
  });

  it("aceita erro que nao e Error", () => {
    expect(mensagemDeErroDeEtapa("network error")).toBe("network error");
    expect(mensagemDeErroDeEtapa(null)).toBe("");
  });
});
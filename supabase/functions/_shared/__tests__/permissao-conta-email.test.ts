import { describe, it, expect } from "vitest";
import { podeSincronizarConta } from "../permissao-conta-email.ts";

const contaPessoal = {
  id: "a1",
  scope_type: "user",
  user_id: "u-1",
  organization_id: null,
};
const contaDaOrg = {
  id: "a2",
  scope_type: "organization",
  user_id: "u-9",
  organization_id: "org-1",
};

describe("podeSincronizarConta (A-086)", () => {
  it("dono sincroniza a propria caixa", () => {
    expect(podeSincronizarConta(contaPessoal, "u-1", [])).toEqual({
      permitido: true,
    });
  });

  it("outra pessoa nao sincroniza caixa pessoal alheia", () => {
    expect(podeSincronizarConta(contaPessoal, "u-2", ["org-1"])).toEqual({
      permitido: false,
      erro: "conta_de_outro_usuario",
    });
  });

  it("caixa da organizacao exige administrador daquela organizacao", () => {
    expect(podeSincronizarConta(contaDaOrg, "u-1", ["org-1"])).toEqual({
      permitido: true,
    });
    expect(podeSincronizarConta(contaDaOrg, "u-1", ["org-7"])).toEqual({
      permitido: false,
      erro: "apenas_admin_da_organizacao",
    });
    expect(podeSincronizarConta(contaDaOrg, "u-1", [])).toEqual({
      permitido: false,
      erro: "apenas_admin_da_organizacao",
    });
  });

  it("conta que a RLS nao devolveu e tratada como inexistente", () => {
    expect(podeSincronizarConta(null, "u-1", ["org-1"])).toEqual({
      permitido: false,
      erro: "conta_nao_encontrada",
    });
  });
});

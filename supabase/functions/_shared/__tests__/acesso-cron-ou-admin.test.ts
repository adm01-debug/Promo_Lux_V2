import { describe, it, expect, vi } from "vitest";
import {
  autorizarCronOuUsuario,
  autorizarCronOuAdmin,
} from "../acesso-cron-ou-admin.ts";

const semUsuario = async () => null;
const comUsuario = async () => ({ id: "u-1" });

describe("autorizarCronOuUsuario (A-086)", () => {
  it("libera o agendador sem resolver JWT nenhum", async () => {
    const usuarioDoToken = vi.fn(comUsuario);
    const acesso = await autorizarCronOuUsuario({
      ehCron: () => true,
      usuarioDoToken,
    });
    expect(acesso).toEqual({ tipo: "cron" });
    expect(usuarioDoToken).not.toHaveBeenCalled();
  });

  it("libera a pessoa autenticada", async () => {
    const acesso = await autorizarCronOuUsuario({
      ehCron: () => false,
      usuarioDoToken: comUsuario,
    });
    expect(acesso).toEqual({ tipo: "usuario", userId: "u-1" });
  });

  it("recusa com 401 quem nao tem sessao", async () => {
    const acesso = await autorizarCronOuUsuario({
      ehCron: () => false,
      usuarioDoToken: semUsuario,
    });
    expect(acesso).toEqual({
      tipo: "negado",
      status: 401,
      erro: "unauthorized",
    });
  });
});

describe("autorizarCronOuAdmin (A-086)", () => {
  it("devolve as organizacoes administradas como escopo", async () => {
    const acesso = await autorizarCronOuAdmin({
      ehCron: () => false,
      usuarioDoToken: comUsuario,
      orgsAdministradas: async () => ["org-1", "org-2"],
    });
    expect(acesso).toEqual({
      tipo: "admin",
      userId: "u-1",
      orgIds: ["org-1", "org-2"],
    });
  });

  it("recusa com 403 quem esta autenticado mas nao administra nada", async () => {
    const acesso = await autorizarCronOuAdmin({
      ehCron: () => false,
      usuarioDoToken: comUsuario,
      orgsAdministradas: async () => [],
    });
    expect(acesso).toEqual({ tipo: "negado", status: 403, erro: "forbidden" });
  });

  it("nao consulta organizacoes quando quem chama e o agendador", async () => {
    const orgsAdministradas = vi.fn(async () => ["org-1"]);
    const acesso = await autorizarCronOuAdmin({
      ehCron: () => true,
      usuarioDoToken: comUsuario,
      orgsAdministradas,
    });
    expect(acesso).toEqual({ tipo: "cron" });
    expect(orgsAdministradas).not.toHaveBeenCalled();
  });
});

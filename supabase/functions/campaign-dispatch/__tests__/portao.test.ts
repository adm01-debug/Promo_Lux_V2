import { describe, it, expect } from "vitest";
import { decidirPortaoDeDisparo } from "../portao.ts";

/**
 * E168 (Q04-J6) — portao de disparo de campanha.
 *
 * Os tres cenarios que a spec manda provar: sem campaign_id 403, organizacao
 * alheia 403, papel leitor 403. O cron continua livre.
 */
describe("decidirPortaoDeDisparo", () => {
  it("cron (service_role) processa todas as organizacoes", () => {
    expect(
      decidirPortaoDeDisparo({
        ehServiceRole: true,
        campaignFilter: null,
        organizacaoDaCampanha: null,
        temPapelSdr: false,
      }),
    ).toEqual({ permitido: true });
  });

  it("usuario sem campaign_id recebe 403 (nao dispara o lote inteiro)", () => {
    const r = decidirPortaoDeDisparo({
      ehServiceRole: false,
      campaignFilter: null,
      organizacaoDaCampanha: "org-1",
      temPapelSdr: true,
    });
    expect(r).toMatchObject({ permitido: false, status: 403, erro: "forbidden_bulk_dispatch" });
  });

  it("campanha inexistente devolve 404, nao 403 silencioso", () => {
    const r = decidirPortaoDeDisparo({
      ehServiceRole: false,
      campaignFilter: "campanha-x",
      organizacaoDaCampanha: null,
      temPapelSdr: false,
    });
    expect(r).toMatchObject({ permitido: false, status: 404, erro: "campaign_not_found" });
  });

  it("usuario de OUTRA organizacao recebe 403", () => {
    const r = decidirPortaoDeDisparo({
      ehServiceRole: false,
      campaignFilter: "campanha-de-outra-org",
      organizacaoDaCampanha: "org-alheia",
      temPapelSdr: false,
    });
    expect(r).toMatchObject({ permitido: false, status: 403, erro: "forbidden_organization" });
  });

  it("papel leitor na propria organizacao recebe 403", () => {
    const r = decidirPortaoDeDisparo({
      ehServiceRole: false,
      campaignFilter: "campanha-1",
      organizacaoDaCampanha: "org-1",
      temPapelSdr: false,
    });
    expect(r).toMatchObject({ permitido: false, status: 403, erro: "forbidden_organization" });
  });

  it("sdr da propria organizacao passa", () => {
    expect(
      decidirPortaoDeDisparo({
        ehServiceRole: false,
        campaignFilter: "campanha-1",
        organizacaoDaCampanha: "org-1",
        temPapelSdr: true,
      }),
    ).toEqual({ permitido: true });
  });

  it("string vazia conta como sem campanha", () => {
    expect(
      decidirPortaoDeDisparo({
        ehServiceRole: false,
        campaignFilter: "",
        organizacaoDaCampanha: "org-1",
        temPapelSdr: true,
      }),
    ).toMatchObject({ permitido: false, status: 403 });
  });
});

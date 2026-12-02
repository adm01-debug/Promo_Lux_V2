import { describe, expect, it } from "vitest";
import { campaignHasEmailStep, campaignToggleAction, checkCampaignActivation, checkCampaignTransition } from "../campaigns";

describe("checkCampaignTransition (etapa 108)", () => {
  it("campanha concluida nao volta a ativa", () => {
    const r = checkCampaignTransition("completed", "active");
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain("duplique");
  });

  it("campanha concluida nao vai para pausada nem rascunho", () => {
    expect(checkCampaignTransition("completed", "paused").allowed).toBe(false);
  });

  it("rascunho vira ativa e pausada volta a ativa", () => {
    expect(checkCampaignTransition("draft", "active").allowed).toBe(true);
    expect(checkCampaignTransition("paused", "active").allowed).toBe(true);
  });

  it("ativa pode ser pausada ou concluida", () => {
    expect(checkCampaignTransition("active", "paused").allowed).toBe(true);
    expect(checkCampaignTransition("active", "completed").allowed).toBe(true);
  });

  it("status desconhecido nao bloqueia correcao manual", () => {
    expect(checkCampaignTransition("qualquer-coisa", "paused").allowed).toBe(
      true,
    );
    expect(checkCampaignTransition(null, "active").allowed).toBe(true);
  });
});

describe("campaignToggleAction (etapa 108)", () => {
  it("nao oferece acao para campanha concluida", () => {
    expect(campaignToggleAction("completed")).toBeNull();
  });

  it("ativa pausa; rascunho e pausada ativam", () => {
    expect(campaignToggleAction("active")?.next).toBe("paused");
    expect(campaignToggleAction("draft")?.next).toBe("active");
    expect(campaignToggleAction("paused")?.next).toBe("active");
  });
});

describe("checkCampaignActivation (etapa 108)", () => {
  it("sequencia com etapa de e-mail ativa", () => {
    expect(
      checkCampaignActivation([{ type: "email", subject: "oi" }]).allowed,
    ).toBe(true);
  });

  it("sequencia vazia, ausente ou so com espera nao ativa e explica o motivo", () => {
    for (const seq of [[], null, undefined, "nao e lista", [{ type: "wait" }, { type: "delay" }]]) {
      const r = checkCampaignActivation(seq);
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/sem etapa de e-mail/);
    }
  });

  it("campaignHasEmailStep ignora item que nao e objeto", () => {
    expect(campaignHasEmailStep([null, 1, "x"])).toBe(false);
    expect(campaignHasEmailStep([{ type: "WAIT" }, { type: "Email" }])).toBe(true);
  });
});

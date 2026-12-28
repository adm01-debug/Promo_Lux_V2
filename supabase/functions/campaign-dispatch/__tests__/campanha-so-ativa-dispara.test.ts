// E171 (R08-68) — cenarios J6-02 e J6-03 da matriz de QA.
//
// `checkCampaignCanRun` e a ultima barreira antes do envio: ele recusa
// campanha concluida e campanha que nao esta ativa (rascunho, pausada,
// arquivada). Antes deste teste a regra existia so no codigo — nenhuma prova
// a sustentava, e uma mutacao que trocasse `!== "active"` por `!== "draft"`
// passaria despercebida.
//
// A mutacao que este teste pega: apagar o `if (campaign.status === "completed")`,
// afrouxar o `!== "active"` ou aceitar sequencia vazia.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

/** O corpo de `checkCampaignCanRun`, do `function` ate a chave de fechamento. */
function corpoDaGuarda(): string {
  const inicio = fonte.indexOf("function checkCampaignCanRun");
  expect(inicio, "checkCampaignCanRun sumiu do campaign-dispatch").toBeGreaterThan(0);
  const fim = fonte.indexOf("\nasync function processCampaign", inicio);
  expect(fim, "o fim de checkCampaignCanRun mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("campaign-dispatch: so campanha ativa com sequencia sai (J6-02, J6-03)", () => {
  it("recusa campanha concluida antes de qualquer outro teste (J6-03)", () => {
    const corpo = corpoDaGuarda();
    expect(corpo).toContain('campaign.status === "completed"');
    expect(corpo).toContain("campaign_completed");
    // A recusa de `completed` vem antes da de "not active": o motivo devolvido
    // e o correto para a UI.
    expect(corpo.indexOf("campaign_completed")).toBeLessThan(corpo.indexOf("campaign_not_active"));
  });

  it("recusa rascunho, pausada e arquivada: exige status exatamente ativo (J6-02)", () => {
    const corpo = corpoDaGuarda();
    expect(corpo).toContain('campaign.status !== "active"');
    expect(corpo).toContain("campaign_not_active");
  });

  it("recusa campanha sem nenhuma etapa de e-mail", () => {
    const corpo = corpoDaGuarda();
    expect(corpo).toContain("normalizeSequence(campaign.sequence");
    expect(corpo).toContain("steps.length === 0");
    expect(corpo).toContain('"empty sequence"');
  });

  it("a guarda roda no laco, e campanha recusada e pulada sem chamar o envio", () => {
    const laco = fonte.slice(fonte.indexOf("for (const campaign of (campaigns"));
    expect(laco, "o laco de campanhas mudou de lugar").not.toBe("");
    const guarda = laco.indexOf("checkCampaignCanRun(campaign)");
    const pula = laco.indexOf("skipped: true");
    const processa = laco.indexOf("processCampaign(");
    expect(guarda, "o laco nao consulta checkCampaignCanRun").toBeGreaterThanOrEqual(0);
    expect(pula, "campanha recusada nao e registrada como pulada").toBeGreaterThan(guarda);
    expect(processa, "processCampaign nao vem depois da guarda").toBeGreaterThan(pula);
  });
});

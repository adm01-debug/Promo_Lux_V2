import { describe, expect, it } from "vitest";
import { formatPullResumo, type PullBitrixResponse } from "./useOracleV2";

const base: PullBitrixResponse = {
  ok: true,
  correlation_id: "c",
  conferidos: 3,
  mudancas: 0,
  missing: 0,
  errors: [],
};

describe("formatPullResumo", () => {
  it("avisa quando nenhum contato foi enviado ao CRM ainda", () => {
    const r = formatPullResumo({ ...base, conferidos: 0 });
    expect(r.tone).toBe("warning");
    expect(r.mensagem).toMatch(/nenhum contato enviado/i);
  });

  it("prioriza o erro sobre a contagem de mudancas", () => {
    const r = formatPullResumo({ ...base, mudancas: 2, errors: ["timeout"] });
    expect(r.tone).toBe("error");
    expect(r.mensagem).toContain("timeout");
  });

  it("avisa que card sumido nao foi apagado", () => {
    const r = formatPullResumo({ ...base, missing: 1 });
    expect(r.tone).toBe("warning");
    expect(r.mensagem).toMatch(/nada foi apagado/i);
  });

  it("resume mudancas aplicadas quando nada falhou", () => {
    const r = formatPullResumo({ ...base, mudancas: 2, estagio: 2, nome: 0 });
    expect(r.tone).toBe("success");
    expect(r.mensagem).toContain("2 mudança");
  });

  it("diz que nada mudou quando a conferencia nao achou diferenca", () => {
    const r = formatPullResumo(base);
    expect(r.tone).toBe("success");
    expect(r.mensagem).toMatch(/nada mudou/i);
  });
});

import { describe, it, expect } from "vitest";
import { describeEnrichFailure } from "@/lib/enrichFailureMessages";

describe("describeEnrichFailure", () => {
  it("usa o status not_found antes de olhar o erro cru", () => {
    const info = describeEnrichFailure("not_found", "HTTP 500 upstream");
    expect(info.title).toBe("CNPJ não encontrado");
    expect(info.severity).toBe("warning");
  });

  it("aponta o CNPJ fora do padrão como causa acionável pelo usuário", () => {
    const info = describeEnrichFailure("failed", "invalid cnpj check digit");
    expect(info.title).toBe("CNPJ fora do padrão");
    expect(info.severity).toBe("error");
    expect(info.actionHint).toMatch(/Corrija o CNPJ/);
  });

  it("separa limite do provedor de credencial recusada", () => {
    expect(describeEnrichFailure("failed", "429 Too Many Requests").title).toBe("Limite do provedor");
    expect(describeEnrichFailure("failed", "401 unauthorized").title).toBe("Credencial recusada");
  });

  it("trata instabilidade como transitória, sem pedir ação", () => {
    const info = describeEnrichFailure("failed", "fetch failed: ECONNRESET");
    expect(info.title).toBe("Provedor indisponível");
    expect(info.severity).toBe("warning");
  });

  it("cai no genérico quando o erro cru não casa com nenhum padrão", () => {
    const info = describeEnrichFailure("failed", "wibble wobble 0xDEAD");
    expect(info.title).toBe("Falha no enriquecimento");
  });

  it("nunca devolve o texto cru do provedor em nenhum campo", () => {
    const raw = "https://api.cnpja.com/office/123?token=segredo => 500 {\"detail\":\"boom\"}";
    const info = describeEnrichFailure("failed", raw);
    const exibido = [info.title, info.description, info.actionHint].join(" ");
    expect(exibido).not.toContain("cnpja.com");
    expect(exibido).not.toContain("segredo");
    expect(exibido).not.toContain("boom");
  });

  it("status sem erro registrado aparece como ainda na fila", () => {
    const info = describeEnrichFailure("pending", null);
    expect(info.title).toBe("Ainda na fila");
  });

  it("failed sem last_error cai no genérico, não em 'ainda na fila'", () => {
    expect(describeEnrichFailure("failed", "   ").title).toBe("Falha no enriquecimento");
  });
});

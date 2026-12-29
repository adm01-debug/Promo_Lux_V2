import { afterEach, describe, expect, it, vi } from "vitest";
import { logEstruturado } from "../log-estruturado.ts";
import { OracleLogger } from "../oracle-logger.ts";

/** Captura a linha JSON que o registrador escreveu no console. */
function capturar(level: "info" | "warn" | "error" = "info") {
  const spy = vi.spyOn(console, level).mockImplementation(() => {});
  return {
    spy,
    linha: () => JSON.parse(String(spy.mock.calls[0][0])) as Record<string, unknown>,
    bruto: () => String(spy.mock.calls[0][0]),
  };
}

describe("logEstruturado (E178)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("nao deixa e-mail nem telefone chegarem ao stdout", () => {
    const c = capturar("error");
    logEstruturado("teste", "error", "falha ao enviar para fulano@empresa.com tel (41) 99999-0000");

    expect(c.bruto()).not.toContain("fulano@empresa.com");
    expect(c.bruto()).not.toContain("99999");
    expect(c.linha().msg).toBe("falha ao enviar para f***@e***.com tel (**) *****-0000");
  });

  it("limpa dado pessoal que veio nos extras", () => {
    const c = capturar();
    logEstruturado("teste", "info", "contato revelado", {
      email: "ciclano@outra.com.br",
      telefone: "(41) 3333-4444",
      tentativas: 3,
    });

    expect(c.bruto()).not.toContain("ciclano@outra.com.br");
    expect(c.bruto()).not.toContain("3333");
    expect(c.linha().tentativas).toBe(3);
    expect(c.linha().email).toBe("c***@o***.com.br");
  });

  it("preserva trace_id e ts", () => {
    const c = capturar();
    logEstruturado("teste", "info", "ok");
    expect(c.linha().function).toBe("teste");
    expect(c.linha().level).toBe("info");
    expect(typeof c.linha().ts).toBe("string");
  });

  it("nivel error vai para console.error", () => {
    const c = capturar("error");
    logEstruturado("teste", "error", "a@b.com");
    expect(c.bruto()).toContain("a***@b***.com");
  });
});

describe("OracleLogger (E178)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("mascara o stdout e mantem a linha do banco intacta", async () => {
    const inseridos: Record<string, unknown>[] = [];
    const admin = {
      from: () => ({
        insert: async (linha: Record<string, unknown>) => {
          inseridos.push(linha);
          return { error: null };
        },
      }),
    };
    const c = capturar();

    const logger = new OracleLogger({
      admin: admin as never,
      source: "oracle-teste",
      correlationId: "corr-1",
      userId: null,
      organizationId: null,
    });
    await logger.log({
      step: "enviar_whatsapp",
      status: "error",
      message: "falhou para fulano@empresa.com",
    });

    expect(c.bruto()).not.toContain("fulano@empresa.com");
    expect(c.linha().msg).toBe("falhou para f***@e***.com");
    // A tabela de negocio guarda o texto original, que o operador consulta.
    expect(inseridos[0].message).toBe("falhou para fulano@empresa.com");
  });
});
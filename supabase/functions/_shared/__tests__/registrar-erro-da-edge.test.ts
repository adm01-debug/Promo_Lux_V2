// E156 (G02-J6): erro da funcao do servidor cai no mesmo painel do erro de tela.
// Sem dado pessoal no corpo, agrupado por fingerprint, e so grava quando ha rastreio.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fingerprintarEdge,
  mensagemDoErro,
  registrarErroDaEdge,
  traceIdUuid,
} from "../registrar-erro-da-edge.ts";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";
const TRACE_UUID = "4bf92f35-77b3-4da6-a3ce-929d0e0e4736";

function requisicao(comTrace = true): Request {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "user-agent": "jest/1.0",
  };
  if (comTrace) headers.traceparent = `00-${TRACE}-00f067aa0ba902b7-01`;
  return new Request("https://exemplo.test/functions/v1/mcp-query?token=abc", {
    method: "POST",
    headers,
  });
}

describe("mensagemDoErro", () => {
  it("mascara e-mail, CPF e token da mensagem", () => {
    const msg = mensagemDoErro(
      new Error(
        "falhou para joao@empresa.com cpf 123.456.789-00 bearer abc123token",
      ),
    );
    expect(msg).not.toContain("joao@empresa.com");
    expect(msg).not.toContain("123.456.789-00");
    expect(msg).not.toContain("abc123token");
    expect(msg).toContain("falhou");
  });

  it("põe o codigo do contrato na frente e trunca", () => {
    expect(
      mensagemDoErro("estourou", "interno").startsWith("[interno] estourou"),
    ).toBe(true);
    const longa = mensagemDoErro("x".repeat(5000));
    expect(longa.length).toBe(1000);
  });

  it("objeto sem mensagem vira JSON, nunca vazio", () => {
    expect(mensagemDoErro(undefined)).toBe("erro sem mensagem");
    expect(mensagemDoErro({})).toBe("{}");
  });
});

describe("traceIdUuid", () => {
  it("trace do cabecalho vira uuid para a coluna do painel", () => {
    expect(traceIdUuid(requisicao())).toBe(TRACE_UUID);
    expect(traceIdUuid(requisicao(false))).toBeNull();
    expect(traceIdUuid(null)).toBeNull();
  });
});

describe("fingerprintarEdge", () => {
  it("agrupa a mesma falha mesmo com ids diferentes", async () => {
    const a = await fingerprintarEdge("mcp-query", "falhou no id 123");
    const b = await fingerprintarEdge("mcp-query", "falhou no id 987");
    expect(a).toBe(b);
    expect(a).toHaveLength(32);
  });

  it("separa funcoes diferentes", async () => {
    const a = await fingerprintarEdge("mcp-query", "falhou");
    const b = await fingerprintarEdge("public-api", "falhou");
    expect(a).not.toBe(b);
  });
});

describe("registrarErroDaEdge", () => {
  let envio: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://projeto.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "chave-de-servico");
    envio = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", envio);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sem traceparent nao grava nada", async () => {
    const ok = await registrarErroDaEdge({
      funcao: "mcp-query",
      erro: new Error("falhou"),
      req: requisicao(false),
    });
    expect(ok).toBe(false);
    expect(envio).not.toHaveBeenCalled();
  });

  it("sem requisicao nao grava nada", async () => {
    const ok = await registrarErroDaEdge({
      funcao: "mcp-query",
      erro: new Error("falhou"),
    });
    expect(ok).toBe(false);
    expect(envio).not.toHaveBeenCalled();
  });

  it("com traceparent grava 1 linha com origem edge e o rastreio enviado", async () => {
    const ok = await registrarErroDaEdge({
      funcao: "mcp-query",
      erro: new Error("falhou para joao@empresa.com"),
      req: requisicao(),
      codigo: "consulta_falhou",
      codigoHttp: 500,
    });

    expect(ok).toBe(true);
    expect(envio).toHaveBeenCalledTimes(1);
    const [url, init] = envio.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://projeto.test/functions/v1/error-report");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer chave-de-servico",
    );

    const corpo = JSON.parse(String(init.body));
    expect(corpo.origem).toBe("edge");
    expect(corpo.edge_function).toBe("mcp-query");
    expect(corpo.trace_id).toBe(TRACE_UUID);
    expect(corpo.codigo_http).toBe(500);
    expect(corpo.message.startsWith("[consulta_falhou]")).toBe(true);
    expect(corpo.message).not.toContain("joao@empresa.com");
    // corpo de requisicao nunca vai junto
    expect(JSON.stringify(corpo)).not.toContain("token=abc");
  });

  it("falha do coletor nao derruba a requisicao", async () => {
    envio.mockImplementationOnce(async () => {
      throw new Error("rede fora");
    });
    await expect(
      registrarErroDaEdge({
        funcao: "mcp-query",
        erro: new Error("falhou"),
        req: requisicao(),
      }),
    ).resolves.toBe(false);
  });

  it("sem as chaves do projeto nao tenta enviar", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    const ok = await registrarErroDaEdge({
      funcao: "mcp-query",
      erro: new Error("falhou"),
      req: requisicao(),
    });
    expect(ok).toBe(false);
    expect(envio).not.toHaveBeenCalled();
  });
});

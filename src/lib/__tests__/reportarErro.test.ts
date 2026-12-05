import { describe, it, expect, vi, beforeEach } from "vitest";
import { descreverErro, reportarErro, resetarEnvioDeErros } from "../reportarErro";

describe("reportarErro (etapa 291)", () => {
  beforeEach(() => {
    resetarEnvioDeErros();
    vi.stubEnv("VITE_SUPABASE_URL", "https://projeto.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "chave-publica");
  });

  it("origem de consulta do React Query e aceita e chega no corpo", () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    reportarErro("query", new Error("leitura falhou"), {
      forcar: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      agora: () => 10_000,
    });
    const corpo = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(corpo.origem).toBe("query");
    expect(corpo.message).toBe("leitura falhou");
  });

  it("extrai mensagem e stack de um Error", () => {
    const erro = new Error("quebrou");
    expect(descreverErro(erro)).toEqual({ message: "quebrou", stack: erro.stack });
  });

  it("aceita string, objeto com message e valor primitivo", () => {
    expect(descreverErro("falha crua")).toEqual({ message: "falha crua" });
    expect(descreverErro({ message: "objeto" })).toEqual({ message: "objeto", stack: undefined });
    expect(descreverErro(42).message).toBe("42");
  });

  it("envia para a edge com a chave publica e o corpo esperado", () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    const enviado = reportarErro("error", new Error("falhou"), {
      forcar: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      agora: () => 10_000,
    });

    expect(enviado).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://projeto.supabase.co/functions/v1/error-report");
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe("chave-publica");
    expect(headers.Authorization).toBe("Bearer chave-publica");
    const corpo = JSON.parse(String(init.body)) as Record<string, string>;
    expect(corpo.origem).toBe("error");
    expect(corpo.message).toBe("falhou");
  });

  it("nao envia fora de producao (console basta em dev)", () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
    expect(reportarErro("error", new Error("x"), { fetchImpl: fetchMock as unknown as typeof fetch })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("respeita 1 envio por segundo e o teto de 5 por carregamento", () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
    const opcoes = (t: number) => ({
      forcar: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      agora: () => t,
    });

    expect(reportarErro("error", new Error("a"), opcoes(1000))).toBe(true);
    expect(reportarErro("error", new Error("b"), opcoes(1200))).toBe(false);

    for (let i = 0; i < 10; i++) {
      reportarErro("error", new Error(`c${i}`), opcoes(5000 + i * 2000));
    }
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("sem configuracao do Supabase nao tenta enviar", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
    expect(reportarErro("error", new Error("x"), { forcar: true, fetchImpl: fetchMock as unknown as typeof fetch })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
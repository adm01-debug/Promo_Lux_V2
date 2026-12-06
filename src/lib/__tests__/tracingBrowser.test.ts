import { describe, it, expect, vi, afterEach } from "vitest";
import {
  instrumentarFetchComTraceparent,
  ehChamadaDeEdgeFunction,
  mesmaOrigem,
} from "../tracingBrowser";

const ORIGEM = "https://projeto.supabase.co";
const TRACE = "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01";

function alvoFalso() {
  const chamadas: { url: string; init?: RequestInit }[] = [];
  const fetchFalso = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    chamadas.push({ url, init });
    return Promise.resolve(new Response("{}", { status: 200 }));
  });
  return { alvo: { fetch: fetchFalso as unknown as typeof fetch }, chamadas };
}

const desfazer: (() => void)[] = [];
afterEach(() => {
  while (desfazer.length) desfazer.pop()!();
});

describe("mesmaOrigem", () => {
  it("aceita subcaminho da origem e ignora barra final", () => {
    expect(mesmaOrigem(`${ORIGEM}/functions/v1/ai-agent`, `${ORIGEM}/`)).toBe(
      true,
    );
  });

  it("recusa domínio parecido que não é a origem", () => {
    expect(
      mesmaOrigem(
        "https://projeto.supabase.co.evil.com/functions/v1/x",
        ORIGEM,
      ),
    ).toBe(false);
  });

  it("recusa string vazia", () => {
    expect(mesmaOrigem("", ORIGEM)).toBe(false);
  });
});

describe("ehChamadaDeEdgeFunction", () => {
  it("só aceita o caminho de edge function na origem do projeto", () => {
    expect(
      ehChamadaDeEdgeFunction(`${ORIGEM}/functions/v1/ai-agent`, ORIGEM),
    ).toBe(true);
    expect(ehChamadaDeEdgeFunction(`${ORIGEM}/rest/v1/companies`, ORIGEM)).toBe(
      false,
    );
    expect(
      ehChamadaDeEdgeFunction("https://maps.googleapis.com/maps/api", ORIGEM),
    ).toBe(false);
  });
});

describe("instrumentarFetchComTraceparent", () => {
  it("carimba traceparent em chamada de edge function", async () => {
    const { alvo, chamadas } = alvoFalso();
    desfazer.push(
      instrumentarFetchComTraceparent({
        origem: ORIGEM,
        alvo,
        gerar: () => TRACE,
      }),
    );

    await alvo.fetch(`${ORIGEM}/functions/v1/ai-agent`, {
      method: "POST",
      body: "{}",
    });

    const cabecalhos = new Headers(chamadas[0].init?.headers);
    expect(cabecalhos.get("traceparent")).toBe(TRACE);
    expect(chamadas[0].init?.method).toBe("POST");
  });

  it("não vaza traceparent para API de terceiro", async () => {
    const { alvo, chamadas } = alvoFalso();
    desfazer.push(
      instrumentarFetchComTraceparent({
        origem: ORIGEM,
        alvo,
        gerar: () => TRACE,
      }),
    );

    await alvo.fetch("https://maps.googleapis.com/maps/api/geocode");

    expect(new Headers(chamadas[0].init?.headers).has("traceparent")).toBe(
      false,
    );
  });

  it("não mexe em chamada REST do próprio Supabase", async () => {
    const { alvo, chamadas } = alvoFalso();
    desfazer.push(
      instrumentarFetchComTraceparent({
        origem: ORIGEM,
        alvo,
        gerar: () => TRACE,
      }),
    );

    await alvo.fetch(`${ORIGEM}/rest/v1/companies?select=*`);

    expect(new Headers(chamadas[0].init?.headers).has("traceparent")).toBe(
      false,
    );
  });

  it("respeita traceparent que já veio na requisição", async () => {
    const { alvo, chamadas } = alvoFalso();
    const existente = "00-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-bbbbbbbbbbbbbbbb-01";
    desfazer.push(
      instrumentarFetchComTraceparent({
        origem: ORIGEM,
        alvo,
        gerar: () => TRACE,
      }),
    );

    await alvo.fetch(`${ORIGEM}/functions/v1/x`, {
      headers: { traceparent: existente },
    });

    expect(new Headers(chamadas[0].init?.headers).get("traceparent")).toBe(
      existente,
    );
  });

  it("devolve o fetch original ao desfazer", () => {
    const { alvo } = alvoFalso();
    const original = alvo.fetch;
    const off = instrumentarFetchComTraceparent({
      origem: ORIGEM,
      alvo,
      gerar: () => TRACE,
    });
    expect(alvo.fetch).not.toBe(original);
    off();
    expect(alvo.fetch).toBe(original);
  });

  it("não derruba a requisição quando a instrumentação falha", async () => {
    const { alvo, chamadas } = alvoFalso();
    desfazer.push(
      instrumentarFetchComTraceparent({
        origem: ORIGEM,
        alvo,
        gerar: () => {
          throw new Error("gerador quebrado");
        },
      }),
    );

    await expect(
      alvo.fetch(`${ORIGEM}/functions/v1/x`),
    ).resolves.toBeInstanceOf(Response);
    expect(chamadas).toHaveLength(1);
    expect(new Headers(chamadas[0].init?.headers).has("traceparent")).toBe(
      false,
    );
  });
});

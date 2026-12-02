// Etapa 171 de docs/qa/04-PLANO.md (achado G17-4): a espera somada dentro de
// uma invocação do cliente de Instagram tem teto. O recuo longo é da fila
// (`next_run_at` no instagram-worker), não do `sleep` dentro da função.
import { describe, it, expect, vi } from "vitest";
import { HikerClient, HikerError } from "../hiker-client.ts";

interface Chamada {
  esperas: number[];
  tentativas: number;
}

/** Cliente com rede e sono falsos: registra quanto dormiria e quantas vezes tentou. */
function clienteComFalha(status: number, opts: Record<string, unknown> = {}) {
  const chamada: Chamada = { esperas: [], tentativas: 0 };
  const client = new HikerClient({
    apiKey: "chave-de-teste",
    mockMode: false,
    fetchImpl: vi.fn(async () => {
      chamada.tentativas += 1;
      return new Response("rate limited", {
        status,
        headers: status === 429 ? { "retry-after": "300" } : {},
      });
    }) as unknown as typeof fetch,
    sleep: async (ms: number) => {
      chamada.esperas.push(ms);
    },
    ...opts,
  });
  return { client, chamada };
}

describe("HikerClient — teto de espera por invocação", () => {
  it("não dorme os 300s do Retry-After: devolve erro retryable para a fila reagendar", async () => {
    const { client, chamada } = clienteComFalha(429);

    const erro = await client.fetchProfile("acme").then(() => null).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(HikerError);
    expect((erro as HikerError).retryable).toBe(true);
    expect((erro as HikerError).errorClass).toBe("rate_limit");
    expect((erro as HikerError).message).toContain("reagendado pela fila");
    // Retry-After de 300s não cabe no teto de 20s: nenhuma espera dentro da invocação.
    expect(chamada.esperas).toEqual([]);
    expect(chamada.tentativas).toBe(1);
    // O prazo do provedor é preservado para a fila usar como next_run_at.
    expect((erro as HikerError).retryAfterMs).toBeGreaterThanOrEqual(240_000);
  });

  it("ainda tenta de novo quando o recuo cabe no teto, e soma as esperas", async () => {
    // Recuo base de 2s com teto de 20s: as 3 tentativas restantes cabem.
    const { client, chamada } = clienteComFalha(503, {
      baseDelayMs: 2_000,
      capDelayMs: 4_000,
      maxAttempts: 4,
    });

    const erro = await client.fetchPosts("acme", 10).then(() => null).catch((e: unknown) => e);

    expect((erro as HikerError).errorClass).toBe("server");
    expect(chamada.tentativas).toBe(4);
    expect(chamada.esperas.length).toBe(3);
    const total = chamada.esperas.reduce((a, b) => a + b, 0);
    expect(total).toBeLessThanOrEqual(20_000);
  });

  it("para de tentar quando a soma das esperas ultrapassaria o teto informado", async () => {
    const { client, chamada } = clienteComFalha(503, {
      baseDelayMs: 4_000,
      capDelayMs: 4_000,
      maxAttempts: 4,
      esperaTotalMaxMs: 5_000,
    });

    await client.fetchHashtag("#acme", 10).catch(() => null);

    // Primeiro recuo (~4s) cabe; o segundo estouraria os 5s de teto.
    expect(chamada.esperas.length).toBe(1);
    expect(chamada.tentativas).toBe(2);
  });

  it("erro não-retryable continua falhando na hora, sem espera", async () => {
    const { client, chamada } = clienteComFalha(401);

    const erro = await client.fetchProfile("acme").then(() => null).catch((e: unknown) => e);

    expect((erro as HikerError).errorClass).toBe("auth");
    expect((erro as HikerError).retryable).toBe(false);
    expect(chamada.esperas).toEqual([]);
    expect(chamada.tentativas).toBe(1);
  });
});

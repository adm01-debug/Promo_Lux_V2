import { beforeEach, describe, expect, it, vi } from "vitest";

const chamadasRpc: { fn: string; args: Record<string, unknown> }[] = [];
let respostaRpc: { data: unknown; error: { message: string } | null } = {
  data: [{ allowed: true, current_count: 5, reset_at: "2026-12-31T20:00:00Z" }],
  error: null,
};
let chamouFetch: number[] = [];

vi.mock("../places-fallback.ts", () => ({
  fetchPlacesResults: (...args: unknown[]) => {
    chamouFetch.push(args.length);
    return Promise.resolve([{ name: "Empresa" }]);
  },
}));

vi.mock("../org-function-rate-limit.ts", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../org-function-rate-limit.ts")>();
  return {
    ...real,
    checkFunctionRateLimit: (
      client: unknown,
      input: Record<string, unknown>,
    ) => {
      chamadasRpc.push({ fn: "checkFunctionRateLimit", args: input });
      return real.checkFunctionRateLimit(
        {
          rpc: () => Promise.resolve(respostaRpc),
        } as never,
        input as never,
      );
    },
  };
});

import { resetRateLimitTolerance } from "../api-rate-limit.ts";
import {
  FUNCAO_CONTADOR_PLACES,
  LIMITE_CONSULTAS_PLACES_POR_HORA,
  fetchPlacesComTeto,
  podeConsultarPlaces,
} from "../places-orcamento.ts";

const ORG = "11111111-1111-1111-1111-111111111111";

describe("places-orcamento (E063 / O23-teto-places)", () => {
  beforeEach(() => {
    resetRateLimitTolerance();
    chamadasRpc.length = 0;
    chamouFetch = [];
    respostaRpc = {
      data: [
        { allowed: true, current_count: 5, reset_at: "2026-12-31T20:00:00Z" },
      ],
      error: null,
    };
  });

  it("com contador em 240 a contingencia nao chama fetch e devolve a recusa", async () => {
    respostaRpc = {
      data: [
        {
          allowed: false,
          current_count: 241,
          reset_at: "2026-12-31T20:00:00Z",
        },
      ],
      error: null,
    };
    const r = await fetchPlacesComTeto(
      { rpc: () => Promise.resolve(respostaRpc) } as never,
      {
        organizationId: ORG,
        keywords: ["restaurante"],
      },
    );
    expect(r.linhas).toBeNull();
    expect(r.recusado?.status).toBe(429);
    expect(r.recusado?.error).toBe("rate_limit_exceeded");
    expect(chamouFetch).toHaveLength(0);
    expect(chamadasRpc[0].args.functionName).toBe(FUNCAO_CONTADOR_PLACES);
    expect(chamadasRpc[0].args.limitPerHour).toBe(
      LIMITE_CONSULTAS_PLACES_POR_HORA,
    );
  });

  it("com teto livre chama fetchPlacesResults uma vez", async () => {
    const r = await fetchPlacesComTeto(
      { rpc: () => Promise.resolve(respostaRpc) } as never,
      {
        organizationId: ORG,
        keywords: ["restaurante"],
      },
    );
    expect(r.recusado).toBeNull();
    expect(r.linhas).toHaveLength(1);
    expect(chamouFetch).toHaveLength(1);
  });

  it("contador indisponivel (RPC com erro) recusa fechado com 503", async () => {
    respostaRpc = { data: null, error: { message: "boom" } };
    const r = await fetchPlacesComTeto(
      { rpc: () => Promise.resolve(respostaRpc) } as never,
      {
        organizationId: ORG,
        keywords: ["restaurante"],
      },
    );
    expect(r.linhas).toBeNull();
    expect(r.recusado?.status).toBe(503);
    expect(chamouFetch).toHaveLength(0);
  });

  it("podeConsultarPlaces devolve null quando liberado", async () => {
    const d = await podeConsultarPlaces(
      { rpc: () => Promise.resolve(respostaRpc) } as never,
      {
        organizationId: ORG,
      },
    );
    expect(d).toBeNull();
  });
});

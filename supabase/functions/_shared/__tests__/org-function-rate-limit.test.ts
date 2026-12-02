import { beforeEach, describe, expect, it } from "vitest";
import { resetRateLimitTolerance } from "../api-rate-limit.ts";
import {
  checkFunctionRateLimit,
  rateLimitResponseBody,
  type RpcCapableClient,
} from "../org-function-rate-limit.ts";

type Chamada = { fn: string; args: Record<string, unknown> };

function clienteFake(
  resposta: { data: unknown; error: { message: string } | null },
  registro: Chamada[] = [],
): RpcCapableClient {
  return {
    rpc(fn, args) {
      registro.push({ fn, args });
      return Promise.resolve(resposta);
    },
  };
}

describe("checkFunctionRateLimit", () => {
  beforeEach(() => resetRateLimitTolerance());

  it("libera (null) quando a RPC devolve allowed=true", async () => {
    const chamadas: Chamada[] = [];
    const client = clienteFake(
      { data: [{ allowed: true, current_count: 3, reset_at: "2026-12-02T14:00:00Z" }], error: null },
      chamadas,
    );
    const decisao = await checkFunctionRateLimit(client, {
      functionName: "ai-agent",
      organizationId: "11111111-1111-1111-1111-111111111111",
      limitPerHour: 120,
    });
    expect(decisao).toBeNull();
    expect(chamadas[0].fn).toBe("check_org_function_rate_limit");
    expect(chamadas[0].args._scope_kind).toBe("organization");
    expect(chamadas[0].args._scope_id).toBe("11111111-1111-1111-1111-111111111111");
  });

  it("recusa com 429 quando o teto foi atingido", async () => {
    const client = clienteFake({
      data: [{ allowed: false, current_count: 121, reset_at: "2026-12-02T14:00:00Z" }],
      error: null,
    });
    const decisao = await checkFunctionRateLimit(client, {
      functionName: "ai-agent",
      userId: "22222222-2222-2222-2222-222222222222",
      limitPerHour: 120,
    });
    expect(decisao?.status).toBe(429);
    expect(decisao?.error).toBe("rate_limit_exceeded");
    expect(decisao?.currentCount).toBe(121);
  });

  it("usa escopo de usuario quando nao ha organizacao", async () => {
    const chamadas: Chamada[] = [];
    const client = clienteFake({ data: [{ allowed: true }], error: null }, chamadas);
    await checkFunctionRateLimit(client, {
      functionName: "ai-agent",
      organizationId: null,
      userId: "22222222-2222-2222-2222-222222222222",
      limitPerHour: 10,
    });
    expect(chamadas[0].args._scope_kind).toBe("user");
  });

  it("falha FECHADO (503) quando a RPC devolve erro", async () => {
    const client = clienteFake({ data: null, error: { message: "boom" } });
    const decisao = await checkFunctionRateLimit(client, {
      functionName: "web-scrape-enqueue",
      organizationId: "11111111-1111-1111-1111-111111111111",
      limitPerHour: 300,
    });
    expect(decisao?.status).toBe(503);
    expect(decisao?.error).toBe("rate_limit_unavailable");
    expect(decisao?.retryAfter).toBe("5");
  });

  it("falha FECHADO quando a resposta nao tem decisao booleana", async () => {
    for (const data of [null, [], [{ current_count: 7 }], "boom"]) {
      const decisao = await checkFunctionRateLimit(clienteFake({ data, error: null }), {
        functionName: "web-scrape-extract",
        organizationId: "11111111-1111-1111-1111-111111111111",
        limitPerHour: 120,
      });
      expect(decisao?.status).toBe(503);
    }
  });

  it("falha FECHADO quando nao ha escopo nenhum", async () => {
    const chamadas: Chamada[] = [];
    const client = clienteFake({ data: [{ allowed: true }], error: null }, chamadas);
    const decisao = await checkFunctionRateLimit(client, {
      functionName: "ai-agent",
      limitPerHour: 120,
    });
    expect(decisao?.status).toBe(503);
    expect(chamadas).toHaveLength(0);
  });

  it("tolera um soluco quando houve contagem bem-sucedida nos ultimos 60 s", async () => {
    const ok = clienteFake({ data: [{ allowed: true, current_count: 1 }], error: null });
    const entrada = {
      functionName: "web-scrape-extract",
      organizationId: "11111111-1111-1111-1111-111111111111",
      limitPerHour: 120,
    };
    expect(await checkFunctionRateLimit(ok, entrada)).toBeNull();
    const quebrado = clienteFake({ data: null, error: { message: "boom" } });
    expect(await checkFunctionRateLimit(quebrado, entrada)).toBeNull();
  });
});

describe("rateLimitResponseBody", () => {
  it("diz o teto e a janela no 429", () => {
    const corpo = rateLimitResponseBody({
      allowed: false,
      currentCount: 121,
      resetAt: "2026-12-02T14:00:00Z",
      status: 429,
      retryAfter: "600",
      error: "rate_limit_exceeded",
      limit: 120,
    });
    expect(corpo.limit).toBe(120);
    expect(corpo.used).toBe(121);
    expect(corpo.reset_at).toBe("2026-12-02T14:00:00Z");
  });

  it("nao promete contagem no 503", () => {
    const corpo = rateLimitResponseBody({
      allowed: false,
      currentCount: null,
      resetAt: null,
      status: 503,
      retryAfter: "5",
      error: "rate_limit_unavailable",
      limit: 120,
    });
    expect(corpo.error).toBe("rate_limit_unavailable");
    expect(corpo.used).toBeUndefined();
  });
});

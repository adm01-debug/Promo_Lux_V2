// E167 (Q04-J3): o aviso de cookie da Lusha que a tela mostra. Executa o
// handler de verdade, com o cofre simulado.
import { afterEach, describe, expect, it, vi } from "vitest";
import { carregarEdge, pedido } from "../../_shared/__tests__/_shims/edge";

const DIA = 86_400_000;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function saude(
  cofre: () => Response | Promise<Response>,
  chave = "chave-do-cofre",
) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => cofre()),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { handler } = await carregarEdge(() => import("../index.ts"), {
    EXTERNAL_VAULT_ANON_KEY: chave,
    SUPABASE_EXTERNAL_ANON_KEY: "",
  });
  const res = await handler(pedido());
  return {
    http: res.status,
    ...((await res.json()) as { status: string; message: string }),
  };
}

/** Meio dia de folga para o arredondamento para baixo não depender do relógio. */
const cookie =
  (
    dias: number | null,
    health_status: string | null = "healthy",
    health_error: string | null = null,
  ) =>
  () =>
    Response.json([
      {
        health_status,
        health_error,
        atualizado_em: new Date(Date.now() - DIA).toISOString(),
        expires_at:
          dias === null
            ? null
            : new Date(Date.now() + (dias + 0.5) * DIA).toISOString(),
      },
    ]);

describe("lusha-cookie-health: classificação", () => {
  it.each([
    ["com folga", "healthy", cookie(30)],
    ["a 8 dias", "healthy", cookie(8)],
    ["a 7 dias", "expiring_soon", cookie(7)],
    ["no último dia", "expiring_soon", cookie(0)],
    ["passado do prazo", "expired", cookie(-1)],
    ["marcado vencido no cofre", "expired", cookie(30, "expired")],
    [
      "marcado com erro no cofre",
      "error",
      cookie(30, "error", "sessão derrubada"),
    ],
    ["ausente do cofre", "expired", () => Response.json([])],
  ])("cookie %s é %s", async (_caso, esperado, cofre) => {
    const r = await saude(cofre);
    expect(r).toMatchObject({ http: 200, status: esperado });
  });

  it("cofre respondendo erro vira 500, sem vazar o motivo", async () => {
    const r = await saude(
      () => new Response("segredo interno", { status: 502 }),
    );
    expect(r).toMatchObject({ http: 500, status: "error" });
    expect(r.message).not.toContain("segredo");
  });

  it("cofre inalcançável vira 500, sem vazar o host", async () => {
    const r = await saude(() => {
      throw new Error("getaddrinfo ENOTFOUND cofre.interno");
    });
    expect(r).toMatchObject({ http: 500, status: "error" });
    expect(r.message).not.toContain("cofre.interno");
  });

  it("sem a chave do cofre o estado é desconhecido", async () => {
    expect(await saude(() => Response.json([]), "")).toMatchObject({
      http: 200,
      status: "unknown",
    });
  });
});

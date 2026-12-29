// E168 (Q04-J7): o que o entregador faz com cada resposta do destino e quem pode
// reenviar. Executa o handler de verdade, sem rede.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  filtroEq,
  pedido,
  pedidoDoCron,
} from "../../_shared/__tests__/_shims/edge";

const ORG = "11111111-1111-4111-8111-111111111111";
const MINUTO = 60_000;
type Deno_ = { resolveDns?: (host: string, tipo: string) => Promise<string[]> };

beforeEach(() => {
  (globalThis as unknown as { Deno: Deno_ }).Deno.resolveDns = async (
    _h,
    tipo,
  ) => (tipo === "A" ? ["93.184.216.34"] : []);
});
afterEach(() => {
  delete (globalThis as unknown as { Deno: Deno_ }).Deno.resolveDns;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

interface Cenario {
  destino?: (init: RequestInit) => Promise<Response>;
  /** Tentativas já feitas antes desta. */
  tentativas?: number;
  requisicao?: Request;
  admin?: boolean;
}

async function despachar({
  destino,
  tentativas = 0,
  requisicao,
  admin = false,
}: Cenario = {}) {
  const rede = vi.fn((_url: unknown, init: RequestInit) =>
    (destino ?? (async () => new Response("ok", { status: 200 })))(init),
  );
  vi.stubGlobal("fetch", rede);
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  const entrega = {
    id: "entrega-1",
    webhook_id: "hook-1",
    event: "deal.created",
    payload: {},
    attempts: tentativas,
  };
  banco.responder = (c) => {
    if (c.tabela === "webhook_deliveries" && c.acao === "select") {
      return c.filtros.some((f) => f[0] === "maybeSingle")
        ? { data: { organization_id: ORG } }
        : { data: [{ id: entrega.id }] };
    }
    if (
      c.tabela === "webhook_deliveries" &&
      (c.dados as { status?: string }).status === "sending"
    ) {
      return { data: [entrega] };
    }
    if (c.tabela === "webhooks" && c.acao === "select") {
      return {
        data: {
          id: "hook-1",
          url: "https://destino.example.com/hook",
          secret: "s",
          active: true,
        },
      };
    }
    if (c.rpc === "has_org_role") return { data: admin };
    return undefined;
  };
  const antes = Date.now();
  const res = await handler(requisicao ?? pedidoDoCron());
  const gravacoes = banco.consultas
    .filter((c) => c.tabela === "webhook_deliveries" && c.acao === "update")
    .map((c) => c.dados as Record<string, unknown>);
  const final = gravacoes.at(-1) ?? {};
  return {
    status: res.status,
    final,
    esperaMin: final.next_retry_at
      ? (Date.parse(final.next_retry_at as string) - antes) / MINUTO
      : null,
    reivindicadas: gravacoes.filter((g) => g.status === "sending").length,
    falhaNoDisjuntor: banco.consultas.some(
      (c) =>
        c.tabela === "circuit_breakers" &&
        c.acao !== "select" &&
        "failure_count" in ((c.dados as object) ?? {}),
    ),
    rede,
    banco,
  };
}

const responde = (status: number) => async () =>
  new Response("corpo", { status });

describe("webhook-dispatcher: decisão depois da resposta", () => {
  it("200 encerra como entregue", async () => {
    const r = await despachar({ destino: responde(200) });
    expect(r.final).toMatchObject({
      status: "success",
      status_code: 200,
      attempts: 1,
      next_retry_at: null,
    });
  });

  it.each([400, 401, 404, 410])(
    "%i desiste na primeira, sem abrir o disjuntor",
    async (status) => {
      const r = await despachar({ destino: responde(status) });
      expect(r.final).toMatchObject({
        status: "failed",
        status_code: status,
        attempts: 1,
        next_retry_at: null,
      });
      expect(r.falhaNoDisjuntor).toBe(false);
    },
  );

  it("429 tenta de novo com o dobro da espera (5 min em vez de 1)", async () => {
    const r = await despachar({ destino: responde(429) });
    expect(r.final).toMatchObject({ status: "retrying", attempts: 1 });
    expect(r.esperaMin).toBeCloseTo(5, 1);
  });

  it("500 tenta de novo em 1 min e conta no disjuntor", async () => {
    const r = await despachar({ destino: responde(500) });
    expect(r.final).toMatchObject({ status: "retrying", status_code: 500 });
    expect(r.esperaMin).toBeCloseTo(1, 1);
    expect(r.falhaNoDisjuntor).toBe(true);
  });

  it("na quinta tentativa o 500 vira falha definitiva", async () => {
    const r = await despachar({ destino: responde(500), tentativas: 4 });
    expect(r.final).toMatchObject({
      status: "failed",
      attempts: 5,
      next_retry_at: null,
    });
  });

  it("destino que não responde em 10 s é abortado e tentado de novo", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const r = await despachar({
      destino: (init) =>
        new Promise((_ok, falha) => {
          init.signal!.addEventListener("abort", () =>
            falha(new Error("tempo esgotado")),
          );
          queueMicrotask(() => vi.advanceTimersByTime(10_000));
        }),
    });
    expect(r.final).toMatchObject({
      status: "retrying",
      attempts: 1,
      error_message: "tempo esgotado",
    });
    expect(r.falhaNoDisjuntor).toBe(true);
  });
});

describe("webhook-dispatcher: reenvio manual", () => {
  const reenvio = (corpo: unknown) => pedido(corpo);

  it("quem não é admin da organização dona da entrega recebe 403 sem enviar nada", async () => {
    const r = await despachar({
      requisicao: reenvio({ delivery_id: "entrega-1" }),
    });
    expect(r.status).toBe(403);
    expect(r.reivindicadas).toBe(0);
    expect(r.rede).not.toHaveBeenCalled();
    const portao = r.banco.consultas.find((c) => c.rpc === "has_org_role")!;
    expect(portao.dados).toEqual({
      _org_id: ORG,
      _user_id: "usuario-1",
      _min_role: "admin",
    });
  });

  it("usuário não dispara o lote inteiro", async () => {
    const r = await despachar({ requisicao: reenvio({}), admin: true });
    expect(r.status).toBe(403);
    expect(r.rede).not.toHaveBeenCalled();
  });

  it("admin reenvia só a entrega pedida", async () => {
    const r = await despachar({
      requisicao: reenvio({ delivery_id: "entrega-1" }),
      admin: true,
    });
    expect(r.status).toBe(200);
    expect(r.final).toMatchObject({ status: "success" });
    const lote = r.banco.consultas.find(
      (c) =>
        c.tabela === "webhook_deliveries" &&
        filtroEq(c, "id") === undefined &&
        c.filtros.some((f) => f[0] === "lt"),
    )!;
    expect(lote.filtros).toContainEqual(["in", "id", ["entrega-1"]]);
  });
});

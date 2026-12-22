import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { avisarPorWebPush } from "../aviso-por-push.ts";

// O modulo roda em Deno; aqui o ambiente e simulado como nos outros testes de
// `_shared` (ver cron-auth.test.ts).
let env: Record<string, string> = {};
Object.assign(globalThis, { Deno: { env: { get: (k: string) => env[k] } } });

beforeEach(() => {
  env = {
    SUPABASE_URL: "https://projeto.supabase.co",
    CRON_SERVICE_KEY: "chave-de-cron",
  };
});

afterEach(() => vi.unstubAllGlobals());

describe("avisarPorWebPush (A-078)", () => {
  it("chama push-send com a organizacao e o usuario do aviso", async () => {
    const fetchFalso = vi.fn(async () =>
      new Response(JSON.stringify({ entregues: 2 }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchFalso);

    const r = await avisarPorWebPush({
      organizationId: "org-1",
      userId: "user-1",
      titulo: "Automacao concluida",
      corpo: "terminou",
      url: "/monitoring",
    });

    expect(r).toEqual({ entregue: true, entregues: 2, motivo: "" });
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://projeto.supabase.co/functions/v1/push-send");
    const corpo = JSON.parse(String(init.body));
    expect(corpo.organization_id).toBe("org-1");
    expect(corpo.user_ids).toEqual(["user-1"]);
    expect(corpo.title).toBe("Automacao concluida");
  });

  it("não considera entregue quando ninguém está inscrito", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ entregues: 0 }), { status: 200 })));
    const r = await avisarPorWebPush({
      organizationId: "org-1",
      userId: "user-1",
      titulo: "t",
      corpo: "c",
    });
    expect(r.entregue).toBe(false);
    expect(r.motivo).toContain("nenhum navegador inscrito");
  });

  it("devolve o motivo quando push-send recusa, sem lançar", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "VAPID ausente" }), { status: 503 })));
    const r = await avisarPorWebPush({ organizationId: "org-1", userId: "u", titulo: "t", corpo: "c" });
    expect(r.entregue).toBe(false);
    expect(r.motivo).toBe("push-send [503]: VAPID ausente");
  });

  it("devolve o motivo quando a rede cai, sem lançar", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("socket hang up"); }));
    const r = await avisarPorWebPush({ organizationId: "org-1", userId: "u", titulo: "t", corpo: "c" });
    expect(r).toEqual({ entregue: false, entregues: 0, motivo: "socket hang up" });
  });

  it("não tenta nada sem URL ou credencial no ambiente", async () => {
    env = { SUPABASE_URL: "https://projeto.supabase.co" };
    const fetchFalso = vi.fn();
    vi.stubGlobal("fetch", fetchFalso);
    const r = await avisarPorWebPush({ organizationId: "org-1", userId: "u", titulo: "t", corpo: "c" });
    expect(r.entregue).toBe(false);
    expect(r.motivo).toContain("sem URL ou credencial");
    expect(fetchFalso).not.toHaveBeenCalled();
  });
});

// E169 (Q04-J9): sem credencial de servico, /health responde so o status e nao
// consulta o banco nem servico externo.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const criarCliente = vi.fn();
let atender: (req: Request) => Promise<Response>;

vi.mock("https://esm.sh/@supabase/supabase-js@2.49.4", () => ({
  createClient: criarCliente,
}));
vi.mock("https://deno.land/std@0.168.0/http/server.ts", () => ({
  serve: (h: typeof atender) => {
    atender = h;
  },
}));

const rede = vi.fn();

beforeAll(async () => {
  vi.stubGlobal("fetch", rede);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "chave-de-servico-de-teste");
  await import("../index.ts");
});

afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("health: sonda publica", () => {
  it.each([
    ["sem credencial", {}],
    ["com token errado", { Authorization: "Bearer outro-token" }],
  ])("%s: 200 so com status e hora, 0 consultas", async (_caso, headers) => {
    const res = await atender(
      new Request("https://exemplo.local/functions/v1/health", { headers }),
    );

    expect(res.status).toBe(200);
    const corpo = await res.json();
    expect(Object.keys(corpo).sort()).toEqual(["status", "timestamp"]);
    expect(corpo.status).toBe("ok");
    expect(criarCliente).not.toHaveBeenCalled();
    expect(rede).not.toHaveBeenCalled();
  });
});

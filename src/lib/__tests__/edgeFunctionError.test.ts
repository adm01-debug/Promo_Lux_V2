import { describe, expect, it } from "vitest";

import { mensagemDoMotivo, motivoDaFalhaDaEdge } from "@/lib/edgeFunctionError";

/**
 * A-001/A-002 — depois que `rls-tests` passou a exigir admin de plataforma, o
 * clique de um admin de organização devolve 403 com
 * `{ reason: "platform_admin_required" }`. `supabase.functions.invoke` joga
 * fora esse corpo e lança só "Edge Function returned a non-2xx status code":
 * sem ler `error.context`, a tela mostraria uma mensagem que não explica nada.
 */
describe("motivoDaFalhaDaEdge", () => {
  it("lê o motivo do corpo da resposta", async () => {
    const err = {
      message: "Edge Function returned a non-2xx status code",
      context: new Response(JSON.stringify({ error: "Forbidden", reason: "platform_admin_required" }), {
        status: 403,
      }),
    };
    await expect(motivoDaFalhaDaEdge(err)).resolves.toBe("platform_admin_required");
  });

  it("não consome o corpo original (usa clone)", async () => {
    const resposta = new Response(JSON.stringify({ reason: "invalid_jwt" }), { status: 401 });
    const err = { context: resposta };
    await expect(motivoDaFalhaDaEdge(err)).resolves.toBe("invalid_jwt");
    await expect(resposta.json()).resolves.toEqual({ reason: "invalid_jwt" });
  });

  it("devolve null quando o corpo não é JSON", async () => {
    const err = { context: new Response("<html>502</html>", { status: 502 }) };
    await expect(motivoDaFalhaDaEdge(err)).resolves.toBeNull();
  });

  it("devolve null quando o erro não tem contexto de resposta", async () => {
    await expect(motivoDaFalhaDaEdge(new Error("sem rede"))).resolves.toBeNull();
    await expect(motivoDaFalhaDaEdge(null)).resolves.toBeNull();
    await expect(motivoDaFalhaDaEdge({ context: { json: "não é função" } })).resolves.toBeNull();
  });

  it("devolve null quando o JSON não traz reason em texto", async () => {
    const err = { context: new Response(JSON.stringify({ reason: 42 }), { status: 403 }) };
    await expect(motivoDaFalhaDaEdge(err)).resolves.toBeNull();
  });
});

describe("mensagemDoMotivo", () => {
  it("explica que a verificação é do administrador da plataforma", () => {
    expect(mensagemDoMotivo("platform_admin_required", "erro cru")).toMatch(
      /administrador da plataforma/,
    );
  });

  it("pede para tentar de novo quando a checagem de papel falhou", () => {
    expect(mensagemDoMotivo("platform_admin_check_failed", "erro cru")).toMatch(/alguns instantes/);
  });

  it("manda entrar de novo quando a sessão expirou", () => {
    expect(mensagemDoMotivo("invalid_jwt", "erro cru")).toMatch(/sessão expirou/i);
    expect(mensagemDoMotivo("missing_bearer_token", "erro cru")).toMatch(/sessão expirou/i);
  });

  it("cai na mensagem original quando o motivo é desconhecido ou ausente", () => {
    expect(mensagemDoMotivo("qualquer_outro", "erro cru")).toBe("erro cru");
    expect(mensagemDoMotivo(null, "erro cru")).toBe("erro cru");
  });
});

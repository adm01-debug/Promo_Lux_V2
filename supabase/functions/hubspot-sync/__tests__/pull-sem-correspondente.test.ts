import { afterEach, describe, expect, it, vi } from "vitest";

// E086: empresa que so existe no HubSpot nao entra sozinha no LUX, mas tambem
// nao pode ser contada como "atualizada".
vi.mock("https://esm.sh/@supabase/supabase-js@2.49.4", () => ({
  createClient: vi.fn(),
}));
vi.stubGlobal("Deno", { serve: vi.fn(), env: { get: () => undefined } });

const { puxarDoHubSpot } = await import("../index.ts");

/** Banco em que so os ids da lista existem; `erro` derruba o update daquele id. */
const banco = (existentes: string[], erro?: string) => ({
  from: () => ({
    update: () => {
      let id = "";
      const consulta = {
        eq: (coluna: string, valor: string) => {
          if (coluna === "hubspot_id") id = valor;
          return consulta;
        },
        is: () => consulta,
        select: async () =>
          id === erro
            ? { data: null, error: { message: "sem permissao" } }
            : {
                data: existentes.includes(id) ? [{ id: `lux-${id}` }] : [],
                error: null,
              },
      };
      return consulta;
    },
  }),
});

const responder = (empresas: string[], negocios: string[]) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    const ids = String(url).includes("/companies/") ? empresas : negocios;
    return new Response(
      JSON.stringify({ results: ids.map((id) => ({ id, properties: {} })) }),
    );
  });

describe("volta do HubSpot (E086)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("separa empresa atualizada de empresa sem par no LUX", async () => {
    responder(["1", "2", "3"], ["10", "11"]);
    const r = await puxarDoHubSpot(
      "chave",
      banco(["1", "10"]),
      "org",
      "2026-12-01",
    );
    expect(r).toMatchObject({
      companies_atualizadas: 1,
      unmatched: 2,
      deals_atualizados: 1,
      failed: 0,
    });
  });

  it("erro do banco conta como falha, nao como sem par", async () => {
    responder(["1", "2"], []);
    const r = await puxarDoHubSpot(
      "chave",
      banco(["1"], "2"),
      "org",
      "2026-12-01",
    );
    expect(r).toMatchObject({
      companies_atualizadas: 1,
      unmatched: 0,
      failed: 1,
    });
  });
});

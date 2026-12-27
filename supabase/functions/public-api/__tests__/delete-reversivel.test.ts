// E169 (Q04-J8): o DELETE da API publica manda para a lixeira (grava
// `deleted_at`, dentro da organizacao da chave) e nunca apaga a linha.
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type Passo = [string, unknown[]];
const consultas: { tabela: string; passos: Passo[] }[] = [];

vi.mock("https://esm.sh/@supabase/supabase-js@2.45.0", () => ({
  createClient: () => ({
    rpc: async (nome: string) =>
      nome === "authenticate_api_key"
        ? {
            data: [
              {
                key_id: "chave-1",
                user_id: "usuario-1",
                scopes: ["read", "write"],
                prefix: "lux_",
                organization_id: "org-1",
                allowed: true,
                current_count: 1,
                reset_at: null,
              },
            ],
            error: null,
          }
        : { data: null, error: { message: `rpc inesperada: ${nome}` } },
    from: (tabela: string) => {
      const registro = { tabela, passos: [] as Passo[] };
      consultas.push(registro);
      const consulta: Record<string, unknown> = {
        then: (ok: (r: unknown) => unknown) => ok({ data: null, error: null }),
        maybeSingle: async () => ({ data: { id: "registro-1" }, error: null }),
      };
      for (const metodo of [
        "insert",
        "update",
        "delete",
        "select",
        "eq",
        "is",
      ]) {
        consulta[metodo] = (...args: unknown[]) => {
          registro.passos.push([metodo, args]);
          return consulta;
        };
      }
      return consulta;
    },
  }),
}));

let atender: (req: Request) => Promise<Response>;

beforeAll(async () => {
  Object.assign(
    (globalThis as unknown as { Deno: Record<string, unknown> }).Deno,
    {
      serve: (h: typeof atender) => {
        atender = h;
      },
    },
  );
  await import("../index.ts");
});

beforeEach(() => {
  consultas.length = 0;
});

const apagar = (recurso: string) =>
  atender(
    new Request(
      `https://exemplo.local/functions/v1/public-api/${recurso}/registro-1`,
      {
        method: "DELETE",
        headers: { "x-api-key": "chave-de-teste" },
      },
    ),
  );

describe("public-api: DELETE e reversivel", () => {
  it.each(["companies", "deals"])("%s vai para a lixeira", async (recurso) => {
    const res = await apagar(recurso);

    expect(res.status).toBe(200);
    const [gravacao] = consultas.filter((c) => c.tabela === recurso);
    const [metodo, [valores]] = gravacao.passos[0];
    expect(metodo).toBe("update");
    expect(Object.keys(valores as object)).toEqual(["deleted_at"]);
    expect((valores as { deleted_at: string }).deleted_at).toBeTruthy();
    expect(gravacao.passos).toContainEqual([
      "eq",
      ["organization_id", "org-1"],
    ]);
    expect(consultas.flatMap((c) => c.passos.map(([m]) => m))).not.toContain(
      "delete",
    );
  });

  it("stakeholders nao e apagado pela API", async () => {
    const res = await apagar("stakeholders");

    expect(res.status).toBe(405);
    expect(consultas.filter((c) => c.tabela === "stakeholders")).toEqual([]);
  });
});

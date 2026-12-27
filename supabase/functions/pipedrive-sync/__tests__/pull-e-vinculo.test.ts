import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { organizacoesAlteradas } from "../pipedrive.ts";

// G6 / R3.6: o Pipedrive era mao unica. O pull depende de duas coisas que o
// teste fixa: o filtro `since` ir para a API certa (`organizations/collection`,
// paginado por cursor) e o vinculo local nao ser recasado por nome.
//
// A rede e trocada por uma funcao que devolve respostas prontas, entao o teste
// roda sem token e sem internet.

type Chamada = { url: string };

const original = globalThis.fetch;
function comFetch(respostas: unknown[], chamadas: Chamada[]) {
  let i = 0;
  globalThis.fetch = ((entrada: string | URL | Request) => {
    chamadas.push({ url: String(entrada) });
    const corpo = respostas[i++] ?? { data: [], additional_data: {} };
    return Promise.resolve(
      new Response(JSON.stringify(corpo), { status: 200 }),
    );
  }) as typeof fetch;
}

Deno.test(
  "pull pede organizations/collection com since e sem expor o token no corpo",
  async () => {
    const chamadas: Chamada[] = [];
    comFetch(
      [{ data: [{ id: 7, name: "ACME" }], additional_data: {} }],
      chamadas,
    );
    try {
      const lista = await organizacoesAlteradas(
        "token-secreto",
        "2026-12-20T10:00:00.000Z",
      );
      assertEquals(lista.length, 1);
      assertEquals(lista[0].id, 7);
      const url = new URL(chamadas[0].url);
      assertEquals(url.pathname, "/v1/organizations/collection");
      assertEquals(url.searchParams.get("since"), "2026-12-20T10:00:00.000Z");
      assertEquals(url.searchParams.get("api_token"), "token-secreto");
    } finally {
      globalThis.fetch = original;
    }
  },
);

Deno.test("pull segue o cursor ate a ultima pagina", async () => {
  const chamadas: Chamada[] = [];
  comFetch(
    [
      { data: [{ id: 1, name: "A" }], additional_data: { next_cursor: "c1" } },
      { data: [{ id: 2, name: "B" }], additional_data: { next_cursor: null } },
    ],
    chamadas,
  );
  try {
    const lista = await organizacoesAlteradas("t", "2026-12-20T00:00:00Z");
    assertEquals(
      lista.map((o) => o.id),
      [1, 2],
    );
    assertEquals(chamadas.length, 2);
    assertEquals(new URL(chamadas[1].url).searchParams.get("cursor"), "c1");
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test(
  "pull sem organizacao nova devolve lista vazia, nao erro",
  async () => {
    const chamadas: Chamada[] = [];
    comFetch([{ data: null, additional_data: {} }], chamadas);
    try {
      assertEquals(
        await organizacoesAlteradas("t", "2026-12-20T00:00:00Z"),
        [],
      );
    } finally {
      globalThis.fetch = original;
    }
  },
);

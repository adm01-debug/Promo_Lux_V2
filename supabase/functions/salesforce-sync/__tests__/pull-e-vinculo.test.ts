import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { contasAlteradas } from "../salesforce.ts";

// G6 / R3.6: o Salesforce era mao unica. O pull depende de duas coisas que o
// teste fixa: o SOQL filtrar por LastModifiedDate e a paginacao do `done` /
// `nextRecordsUrl` ser seguida (o SOQL devolve no maximo 2000 registros por
// lote, e parar no primeiro perderia conta alterada).

type Chamada = { url: string };
const original = globalThis.fetch;

function comFetch(respostas: unknown[], chamadas: Chamada[]) {
  let i = 0;
  globalThis.fetch = ((entrada: string | URL | Request) => {
    chamadas.push({ url: String(entrada) });
    const corpo = respostas[i++] ?? { done: true, records: [] };
    return Promise.resolve(
      new Response(JSON.stringify(corpo), { status: 200 }),
    );
  }) as typeof fetch;
}

Deno.test(
  "pull monta SOQL com LastModifiedDate maior que a ultima sincronizacao",
  async () => {
    const chamadas: Chamada[] = [];
    comFetch(
      [{ done: true, records: [{ Id: "001A", Name: "ACME" }] }],
      chamadas,
    );
    try {
      const contas = await contasAlteradas(
        { access_token: "tok", instance_url: "https://x.my.salesforce.com" },
        "2026-12-20T10:00:00.123Z",
      );
      assertEquals(
        contas.map((c) => c.Id),
        ["001A"],
      );
      const url = new URL(chamadas[0].url);
      assertEquals(url.pathname, "/services/data/v59.0/query");
      const soql = url.searchParams.get("q") ?? "";
      assertEquals(soql.includes("FROM Account"), true);
      // o SOQL nao aceita milissegundos; o corte tem que acontecer antes da query
      assertEquals(soql.includes("2026-12-20T10:00:00Z"), true);
      assertEquals(soql.includes(".123Z"), false);
    } finally {
      globalThis.fetch = original;
    }
  },
);

Deno.test("pull segue nextRecordsUrl ate o ultimo lote", async () => {
  const chamadas: Chamada[] = [];
  comFetch(
    [
      {
        done: false,
        nextRecordsUrl: "/services/data/v59.0/query/01g-2",
        records: [{ Id: "A" }],
      },
      { done: true, records: [{ Id: "B" }] },
    ],
    chamadas,
  );
  try {
    const contas = await contasAlteradas(
      { access_token: "tok", instance_url: "https://x.my.salesforce.com" },
      "2026-12-20T10:00:00Z",
    );
    assertEquals(
      contas.map((c) => c.Id),
      ["A", "B"],
    );
    assertEquals(chamadas.length, 2);
    assertEquals(
      chamadas[1].url,
      "https://x.my.salesforce.com/services/data/v59.0/query/01g-2",
    );
  } finally {
    globalThis.fetch = original;
  }
});

Deno.test("pull sem conta alterada devolve lista vazia", async () => {
  const chamadas: Chamada[] = [];
  comFetch([{ done: true, records: [] }], chamadas);
  try {
    assertEquals(
      await contasAlteradas(
        { access_token: "tok", instance_url: "https://x.my.salesforce.com" },
        "2026-12-20T10:00:00Z",
      ),
      [],
    );
  } finally {
    globalThis.fetch = original;
  }
});

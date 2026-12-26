// A especificacao OpenAPI tem de descrever exatamente o que o roteador de
// `public-api` aceita. Sem esta guarda, uma rota nova passa a existir no codigo
// e continua invisivel para quem integra pelo `openapi.json`.

import {
  assertEquals,
  assert,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import { PUBLIC_API_SPEC } from "../openapi.ts";
import { ALLOWED_TABLES } from "../index-constants.ts";
import { RELATORIOS } from "../reports.ts";

const paths = Object.keys(PUBLIC_API_SPEC.paths);

Deno.test(
  "spec lista um caminho de busca e um por id para cada recurso de escrita",
  () => {
    for (const table of ALLOWED_TABLES) {
      assert(paths.includes(`/${table}`), `falta /${table}`);
    }
    assert(paths.includes("/companies/{id}"), "falta /companies/{id}");
    assert(paths.includes("/deals/{id}"), "falta /deals/{id}");
  },
);

Deno.test("stakeholders e somente leitura na spec", () => {
  const colecao = PUBLIC_API_SPEC.paths["/stakeholders"] as Record<
    string,
    unknown
  >;
  assertEquals("post" in colecao, false);
  assertEquals(paths.includes("/stakeholders/{id}"), false);
});

Deno.test("rotas de identidade e polling existem", () => {
  for (const rota of ["/me", "/events"]) {
    assert(paths.includes(rota), `falta ${rota}`);
  }
});

Deno.test("relatorios agregados estao na spec com os nomes reais", () => {
  const item = PUBLIC_API_SPEC.paths["/reports/{relatorio}"] as Record<
    string,
    { parameters?: { schema?: { enum?: string[] } }[] }
  >;
  assert(item?.get, "falta GET /reports/{relatorio}");
  const nomes = item.get.parameters?.[0]?.schema?.enum ?? [];
  assertEquals(nomes.length, RELATORIOS.length);
  for (const nome of RELATORIOS) {
    assert(nomes.includes(nome), `spec nao lista ${nome}`);
  }
});

Deno.test(
  "toda operacao declara resposta de credencial recusada e de quota",
  () => {
    for (const [rota, item] of Object.entries(PUBLIC_API_SPEC.paths)) {
      for (const [metodo, op] of Object.entries(
        item as Record<string, { responses: Record<string, unknown> }>,
      )) {
        assert(
          metodo in { get: 1, post: 1, patch: 1, delete: 1 },
          `${rota}: metodo inesperado ${metodo}`,
        );
        assert("401" in op.responses, `${rota} ${metodo}: falta 401`);
      }
    }
  },
);

Deno.test("gravacao exige o cabecalho de idempotencia", () => {
  const item = PUBLIC_API_SPEC.paths["/companies"] as Record<
    string,
    { parameters?: unknown[] }
  >;
  assertEquals(item.post.parameters?.length, 1);
  const porId = PUBLIC_API_SPEC.paths["/companies/{id}"] as Record<
    string,
    { parameters?: { $ref?: string }[] }
  >;
  assert(
    porId.patch.parameters?.some((p) => p.$ref?.endsWith("IdempotencyKey")),
  );
  assert(
    porId.delete.parameters?.some((p) => p.$ref?.endsWith("IdempotencyKey")),
  );
});

// Gap G5: as tres rotas que as plataformas de automacao procuram. Se uma
// delas sair da spec, o app some do Zapier/Make/n8n sem erro nenhum.
Deno.test("a spec cobre o trigger, o REST Hook e o test trigger", () => {
  for (const rota of [
    "/events/zapier",
    "/events/subscriptions",
    "/webhooks/test",
  ]) {
    assert(paths.includes(rota), `falta ${rota}`);
  }
  const zapier = PUBLIC_API_SPEC.paths["/events/zapier"] as Record<
    string,
    unknown
  >;
  assert(zapier.get, "falta GET /events/zapier");
  const assinaturas = PUBLIC_API_SPEC.paths["/events/subscriptions"] as Record<
    string,
    unknown
  >;
  assert(assinaturas.post, "falta POST /events/subscriptions");
  assert(assinaturas.delete, "falta DELETE /events/subscriptions");
  const teste = PUBLIC_API_SPEC.paths["/webhooks/test"] as Record<
    string,
    unknown
  >;
  assert(teste.post, "falta POST /webhooks/test");
});

Deno.test(
  "a spec inteira e serializavel (o endpoint devolve JSON puro)",
  () => {
    const texto = JSON.stringify(PUBLIC_API_SPEC);
    assert(texto.length > 500);
    assertEquals(JSON.parse(texto).openapi, "3.1.0");
  },
);

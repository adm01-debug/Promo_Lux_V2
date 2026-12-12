import { assertEquals, assert } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { registrarUsoPlaces, criadorDeRegistroDeUso } from "../places-usage.ts";

// O helper aceita o cliente real do Supabase; nos testes basta o `rpc`.
type ClienteFake = Parameters<typeof registrarUsoPlaces>[0];
const fake = (rpc: (...args: unknown[]) => PromiseLike<{ error: { message: string } | null }>): ClienteFake =>
  ({ rpc } as unknown as ClienteFake);

Deno.test("registrarUsoPlaces envia org, tier e a quantidade de requisicoes", async () => {
  const chamadas: Array<{ nome: string; params: Record<string, unknown> }> = [];
  const ok = await registrarUsoPlaces(
    fake((nome, params) => {
      chamadas.push({ nome: String(nome), params: params as Record<string, unknown> });
      return Promise.resolve({ error: null });
    }),
    { organizationId: "org-1", chamadas: 3 },
  );

  assertEquals(ok, true);
  assertEquals(chamadas.length, 1);
  assertEquals(chamadas[0].nome, "record_places_api_call");
  assertEquals(chamadas[0].params._organization_id, "org-1");
  assertEquals(chamadas[0].params._tier, "pro");
  assertEquals(chamadas[0].params._calls, 3);
});

Deno.test("registrarUsoPlaces nao chama o banco sem organizacao ou sem chamada", async () => {
  let chamou = false;
  const cliente = fake(() => {
    chamou = true;
    return Promise.resolve({ error: null });
  });

  assertEquals(await registrarUsoPlaces(cliente, { organizationId: null }), false);
  assertEquals(await registrarUsoPlaces(cliente, { organizationId: "org-1", chamadas: 0 }), false);
  assertEquals(chamou, false);
});

Deno.test("registrarUsoPlaces engole falha do banco e da excecao", async () => {
  const comErro = await registrarUsoPlaces(
    fake(() => Promise.resolve({ error: { message: "rls" } })),
    { organizationId: "org-1" },
  );
  assertEquals(comErro, false);

  const comExcecao = await registrarUsoPlaces(
    fake(() => Promise.reject(new Error("conexao caiu"))),
    { organizationId: "org-1" },
  );
  assertEquals(comExcecao, false);
  assert(true);
});

Deno.test("criadorDeRegistroDeUso conta uma requisicao por keyword", async () => {
  const contados: number[] = [];
  const registrar = criadorDeRegistroDeUso(
    fake((_nome, params) => {
      contados.push(Number((params as Record<string, unknown>)._calls));
      return Promise.resolve({ error: null });
    }),
    "org-9",
  );

  await registrar();
  await registrar();
  assertEquals(contados, [1, 1]);
});
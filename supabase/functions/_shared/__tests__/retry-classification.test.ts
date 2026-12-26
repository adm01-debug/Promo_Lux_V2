import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isTransientFailure, isRateLimited } from "../retry-classification.ts";

Deno.test("rede ou timeout sem status continua sendo tentado", () => {
  assertEquals(isTransientFailure(null), true);
});

Deno.test("erro do servidor do destino (5xx) continua sendo tentado", () => {
  for (const s of [500, 502, 503, 504])
    assertEquals(isTransientFailure(s), true);
});

Deno.test("4xx de requisicao errada nao e tentado de novo", () => {
  for (const s of [400, 401, 403, 404, 410, 422])
    assertEquals(isTransientFailure(s), false);
});

Deno.test("408, 425 e 429 sao transitorios", () => {
  for (const s of [408, 425, 429]) assertEquals(isTransientFailure(s), true);
});

Deno.test("429 e reconhecido como limite do destino", () => {
  assertEquals(isRateLimited(429), true);
  assertEquals(isRateLimited(500), false);
  assertEquals(isRateLimited(404), false);
});

Deno.test("2xx nao e falha transitoria", () => {
  assertEquals(isTransientFailure(200), false);
});

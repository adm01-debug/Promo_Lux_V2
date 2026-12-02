// Teste do cabeçalho de origem próprio (etapa 178 de docs/qa/04-PLANO.md,
// achado G23-4). Garante que a troca de `npm:@supabase/supabase-js@2/cors`
// por `_shared/cors.ts` manteve exatamente os mesmos valores — se divergir, o
// pré-vôo das 15 funções passa a falhar em produção, e isso não aparece em
// typecheck nenhum.
import { describe, it, expect } from "vitest";
import { corsHeaders } from "../cors.ts";

describe("corsHeaders", () => {
  it("tem as três chaves que as funções espalham na resposta", () => {
    expect(Object.keys(corsHeaders).sort()).toEqual([
      "Access-Control-Allow-Headers",
      "Access-Control-Allow-Methods",
      "Access-Control-Allow-Origin",
    ]);
  });

  it("libera todo cabeçalho que o cliente Supabase manda", () => {
    const liberados = corsHeaders["Access-Control-Allow-Headers"].split(", ");
    expect(liberados).toEqual([
      "authorization",
      "x-client-info",
      "apikey",
      "content-type",
      "x-retry-count",
      "traceparent",
      "tracestate",
      "baggage",
    ]);
  });

  it("libera os métodos que o cliente Supabase usa", () => {
    expect(corsHeaders["Access-Control-Allow-Methods"]).toBe(
      "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    );
  });

  it("mantém a origem curinga que estava em uso", () => {
    expect(corsHeaders["Access-Control-Allow-Origin"]).toBe("*");
  });
});

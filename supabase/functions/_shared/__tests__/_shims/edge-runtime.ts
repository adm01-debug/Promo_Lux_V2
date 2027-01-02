// Shim do import só-de-tipos do runtime Deno (`jsr:@supabase/functions-js/edge-runtime.d.ts`).
// Em produção o Deno usa o globals do edge runtime; no vitest este arquivo
// vazio só satisfaz o import. Nada é executado.
export {};

/**
 * Ponte para `https://deno.land/std@<v>/testing/bdd.ts`.
 *
 * O vitest já expõe `describe`/`it`/`beforeEach` como globais no projeto
 * "edge" (globals: true), então o shim só os reexporta. Sem ele, qualquer
 * teste escrito para `deno test` que use bdd em vez de `Deno.test` quebra
 * na importação por URL.
 */
export const describe = globalThis.describe;
export const it = globalThis.it;
export const before = globalThis.beforeAll;
export const after = globalThis.afterAll;
export const beforeEach = globalThis.beforeEach;
export const afterEach = globalThis.afterEach;

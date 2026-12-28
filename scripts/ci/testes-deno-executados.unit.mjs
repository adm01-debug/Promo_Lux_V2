import assert from "node:assert/strict";
import test from "node:test";
import { auditar, lerIncludeDoEdge, padraoParaRegExp } from "./testes-deno-executados.mjs";

const INCLUDE_REAL = "supabase/functions/**/__tests__/**/*.test.ts";
const comDeno = () => 'import { assert } from "jsr:@std/assert";\nDeno.test("x", () => assert(true));\n';
const semDeno = () => "export const x = 1;\n";

const auditarSo = (arquivos) =>
  auditar({ arquivos, includes: [INCLUDE_REAL], lerArquivo: (a) => (a.includes("puro") ? semDeno() : comDeno()) });

test("o include do project edge e lido do vitest.config.ts", () => {
  const config = `projects: [\n  { name: "unit" },\n  {\n    test: {\n      name: "edge",\n      include: ["${INCLUDE_REAL}"],\n    },\n  },\n]`;
  assert.deepEqual(lerIncludeDoEdge(config), [INCLUDE_REAL]);
});

test("config sem o project edge falha alto em vez de aprovar em silencio", () => {
  assert.throws(() => lerIncludeDoEdge(`projects: [{ name: "unit" }]`), /edge.*nao encontrado/u);
});

test("** atravessa pastas e * nao", () => {
  const regra = padraoParaRegExp(INCLUDE_REAL);
  assert.ok(regra.test("supabase/functions/foo/__tests__/bar.test.ts"));
  assert.ok(regra.test("supabase/functions/a-b/c/__tests__/d/e.test.ts"));
  assert.ok(!regra.test("supabase/functions/foo/bar.test.ts"));
  assert.ok(!regra.test("supabase/functions/foo/__tests__/bar_test.ts"));
});

test("teste coberto pelo include nao vira problema", () => {
  assert.deepEqual(auditarSo(["supabase/functions/foo/__tests__/bar.test.ts"]), []);
});

test("teste fora de __tests__ reprova", () => {
  assert.deepEqual(auditarSo(["supabase/functions/foo/bar.test.ts"]), ["supabase/functions/foo/bar.test.ts"]);
});

test("_test.ts dentro de __tests__ reprova: o include exige .test.ts", () => {
  assert.deepEqual(auditarSo(["supabase/functions/foo/__tests__/bar_test.ts"]), [
    "supabase/functions/foo/__tests__/bar_test.ts",
  ]);
});

test("rls-tests fica fora do escopo por decisao do plano", () => {
  assert.deepEqual(auditarSo(["supabase/functions/rls-tests/index.ts"]), []);
});

test("arquivo absoluto e normalizado antes do filtro de escopo", () => {
  const absoluto = "/repo/supabase/functions/foo/bar.test.ts";
  assert.deepEqual(auditarSo([absoluto]), ["supabase/functions/foo/bar.test.ts"]);
});

test("arquivo sem Deno.test nao entra, mesmo fora de __tests__", () => {
  assert.deepEqual(auditarSo(["supabase/functions/foo/puro.ts"]), []);
});

test("fora de supabase/functions nao e assunto desta guarda", () => {
  assert.deepEqual(auditarSo(["src/foo/bar.ts", "e2e/x.ts"]), []);
});
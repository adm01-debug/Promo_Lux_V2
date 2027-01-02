import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * Guarda da etapa E165 (I07-37): toda spec de `e2e/` é chamada por algum
 * workflow ou está em `EXCECOES`, com o motivo. Spec sem executor fica verde
 * para sempre porque ninguém a roda.
 */
const raiz = path.resolve(__dirname, "../..");

const EXCECOES: Record<string, string> = {
  "e2e/lusha-flows.spec.ts":
    "entra no job E2E do ci.yml pela PR #851 (etapa E164)",
  "e2e/oracle-decisor-flow.spec.ts":
    "E090: exige Supabase real e usuario de teste (oracle-cookies-preflight busca no Vault, oracle-search-decisors chama o Lusha); sem E2E_TEST_EMAIL/E2E_TEST_PASSWORD o proprio teste se marca como skip, entao no job E2E do ci.yml (lista de specs autossuficientes) ele nunca exercitaria nada. Roda por npx playwright test e2e/oracle-decisor-flow.spec.ts com as credenciais",
};

const specs = fs
  .readdirSync(path.join(raiz, "e2e"), { recursive: true, encoding: "utf8" })
  .filter((nome) => nome.endsWith(".spec.ts"))
  .map((nome) => `e2e/${nome}`);

const pastaWorkflows = path.join(raiz, ".github/workflows");
// Sem as linhas de comentário: citar a spec num comentário não a executa.
const workflows = fs
  .readdirSync(pastaWorkflows)
  .flatMap((nome) =>
    fs.readFileSync(path.join(pastaWorkflows, nome), "utf8").split("\n"),
  )
  .filter((linha) => !linha.trim().startsWith("#"))
  .join("\n");

describe("specs de e2e/ têm executor (E165)", () => {
  it("toda spec aparece num workflow ou nas exceções", () => {
    expect(
      specs.filter((s) => !workflows.includes(s) && !(s in EXCECOES)),
    ).toEqual([]);
  });

  it("toda exceção aponta para uma spec que existe", () => {
    expect(Object.keys(EXCECOES).filter((s) => !specs.includes(s))).toEqual([]);
  });
});

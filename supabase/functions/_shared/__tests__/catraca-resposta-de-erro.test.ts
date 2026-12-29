// E152 (A-079): função de borda nova responde erro por `respostaDeErro`
// (error, code, correlation_id). As da lista ainda não migraram; scim,
// public-api e as páginas para pessoas têm contrato próprio e continuam nela.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = resolve(__dirname, "../..");
const PADRAO = /respostaDeErro/;

// Só pode diminuir: ao migrar uma função, apague o nome daqui.
const SEM_FORMATO_UNICO = [
<<<<<<< HEAD
=======
  "audit-stream-runner",
  "auth-rate-limit",
>>>>>>> origin/main
  "bi-embed",
  "calendar-sync",
  "cnpj-enrich",
<<<<<<< HEAD
=======
  "cnpj-enrich-worker",
  "cnpj-settings-status",
>>>>>>> origin/main
  "deliverability-check",
  "email-unsubscribe",
  "email-verify",
<<<<<<< HEAD
=======
  "error-report",
>>>>>>> origin/main
  "extension-ingest",
  "health",
<<<<<<< HEAD
=======
  "instagram-connection-status",
  "instagram-enqueue",
  "instagram-worker",
>>>>>>> origin/main
  "instagram-worker-health",
  "lusha-cookie-health",
  "lusha-decision-makers",
  "mcp",
  "oracle-cookies-preflight",
<<<<<<< HEAD
=======
  "oracle-enrich-contact",
  "oracle-pull-crm",
  "oracle-search-decisors",
>>>>>>> origin/main
  "profile-avatar",
  "public-api",
  "qa-ingest-run",
  "retry-policy-tuner",
  "rls-tests",
  "scim",
  "sla-auto-tune",
  "sync-espelho",
  "track-click",
  "track-open",
  "web-scrape-discover",
  "web-scrape-extract",
];

function usaPadrao(dir: string): boolean {
  return readdirSync(dir, { withFileTypes: true }).some((e) => {
    const caminho = join(dir, e.name);
    if (e.isDirectory()) return e.name !== "__tests__" && usaPadrao(caminho);
    return e.name.endsWith(".ts") && PADRAO.test(readFileSync(caminho, "utf8"));
  });
}

const funcoes = readdirSync(RAIZ).filter((nome) =>
  existsSync(join(RAIZ, nome, "index.ts")),
);
const semPadrao = funcoes.filter((nome) => !usaPadrao(join(RAIZ, nome))).sort();

describe("catraca do formato único de erro", () => {
  it("enxerga as funções", () => {
    expect(funcoes.length).toBeGreaterThanOrEqual(79);
  });

  it("função nova nasce com respostaDeErro", () => {
    expect(
      semPadrao.filter((nome) => !SEM_FORMATO_UNICO.includes(nome)),
    ).toEqual([]);
  });

  it("função migrada sai da lista de exceções", () => {
    expect(
      SEM_FORMATO_UNICO.filter((nome) => !semPadrao.includes(nome)),
    ).toEqual([]);
  });

  it("a lista de exceções não cresce", () => {
<<<<<<< HEAD
    expect(SEM_FORMATO_UNICO.length).toBeLessThanOrEqual(25);
=======
    expect(SEM_FORMATO_UNICO.length).toBeLessThanOrEqual(56);
>>>>>>> origin/main
  });
});

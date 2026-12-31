// E156 (A-052): função de borda nova registra pelo log estruturado, para o
// identificador do pedido não se perder. As da lista ainda não migraram.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = resolve(__dirname, "../..");
const PADRAO = /log-estruturado|createLogger/;

// Só pode diminuir: ao migrar uma função, apague o nome daqui.
const SEM_LOG_ESTRUTURADO = [
  "admin-list-companies",
  "auth-rate-limit",
  "campaign-enqueue-recipients",
  "cnpj-enrich",
  "cnpj-settings-status",
  "conversation-intel",
  "email-oauth-connect",
  "email-oauth-disconnect",
  "email-writer-bulk",
  "error-report",
  "hubspot-sync",
  "instagram-connection-status",
  "lead-score-ai",
  "lusha-decision-makers",
  "lusha-reveal",
  "mcp",
  "mcp-query",
  "news-signals-collect",
  "oracle-enrich-contact",
  "oracle-search-decisors",
  "push-send",
  "scim",
  "technographics-detect",
  "web-scrape-discover",
  "web-scrape-enqueue",
  "web-scrape-extract",
  "web-scrape-status",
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

describe("catraca do log estruturado", () => {
  it("enxerga as funções", () => {
    expect(funcoes.length).toBeGreaterThanOrEqual(79);
  });

  it("função nova nasce com log estruturado", () => {
    expect(
      semPadrao.filter((nome) => !SEM_LOG_ESTRUTURADO.includes(nome)),
    ).toEqual([]);
  });

  it("função migrada sai da lista de exceções", () => {
    expect(
      SEM_LOG_ESTRUTURADO.filter((nome) => !semPadrao.includes(nome)),
    ).toEqual([]);
  });

  it("a lista de exceções não cresce", () => {
    expect(SEM_LOG_ESTRUTURADO.length).toBeLessThanOrEqual(27);
  });
});

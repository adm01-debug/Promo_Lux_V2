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
  "ai-agent",
  "audit-stream-runner",
  "auth-rate-limit",
  "bi-embed",
  "calendar-sync",
  "campaign-dispatch",
  "circuit-breaker-alerts",
  "cnpj-enrich",
  "cnpj-enrich-worker",
  "cnpj-settings-status",
  "conversation-intel",
  "deliverability-check",
  "dlq-alerts",
  "email-oauth-callback",
  "email-oauth-connect",
  "email-oauth-disconnect",
  "email-unsubscribe",
  "email-verify",
  "email-writer-bulk",
  "error-report",
  "extension-ingest",
  "gmaps-proxy",
  "health",
  "hubspot-sync",
  "instagram-connection-status",
  "instagram-enqueue",
  "instagram-worker",
  "instagram-worker-health",
  "lead-score-ai",
  "lusha-cookie-health",
  "lusha-decision-makers",
  "lusha-reveal",
  "lusha-search",
  "mcp",
  "message-send",
  "news-signals-collect",
  "oracle-cookies-preflight",
  "oracle-enrich-contact",
  "oracle-pull-crm",
  "oracle-push-crm",
  "oracle-search-decisors",
  "pipedrive-sync",
  "profile-avatar",
  "prune-job-exports",
  "public-api",
  "push-send",
  "qa-ingest-run",
  "reaper-alerts",
  "retry-policy-tuner",
  "rls-tests",
  "salesforce-sync",
  "scim",
  "scrape-queue-worker",
  "send-scheduled-reports",
  "sla-alerts",
  "sla-auto-tune",
  "sync-espelho",
  "technographics-detect",
  "track-click",
  "track-open",
  "vault-cookie-health",
  "web-scrape-discover",
  "web-scrape-enqueue",
  "web-scrape-extract",
  "webhook-dispatcher",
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
    expect(SEM_FORMATO_UNICO.length).toBeLessThanOrEqual(65);
  });
});

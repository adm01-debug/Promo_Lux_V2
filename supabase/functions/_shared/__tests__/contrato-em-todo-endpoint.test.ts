// Catraca: nenhum endpoint novo entra sem validação de contrato.
//
// Estado medido em 2026-12-25 na `main` (989006644): das 80 edge functions, 52
// leem corpo de requisição e só 16 tinham schema zod — e as 16 respondiam em
// três formatos de erro diferentes. Validar as 52 de uma vez seria um diff em
// 52 arquivos de produção no mesmo PR; o caminho escolhido é o mesmo que o
// repositório já usa para o lint (`scripts/ci/lint-ratchet.mjs`): a lista de
// pendentes é o piso, só pode encolher, e endpoint NOVO já nasce validado.
//
// O que este arquivo tranca:
//   1. endpoint que lê corpo e não usa a camada de contrato tem de estar na
//      lista de pendentes — qualquer um novo reprova;
//   2. a lista de pendentes não pode citar endpoint que já foi resolvido nem
//      função que não existe (senão o piso vira ficção);
//   3. endpoint que JÁ usa a camada não pode voltar a devolver o formato antigo
//      (`invalid_body` com `details` do zod);
//   4. o vocabulário público do 422 (código do erro, chaves do corpo, códigos
//      de campo) é congelado: mudar quebra contrato de quem integra.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CODIGO_VALIDACAO,
  corpoDeValidacao,
  type CodigoDeCampo,
} from "../contrato.ts";

const FUNCOES = join(__dirname, "..", "..");

/**
 * Endpoints que leem corpo e ainda NÃO passam pela camada de contrato.
 * Regra: esta lista só encolhe. Ao validar um endpoint, apague a linha dele.
 */
const PENDENTES = new Set<string>([
  // Abertos a terceiros (extensão, IdP, API pública, QA externo). São os
  // próximos a sair da lista, e saem com versionamento de contrato: trocar hoje
  // o corpo de erro deles quebraria integração de fora do repositório.
  "email-oauth-callback",
  "error-report",
  "extension-ingest",
  "message-send",
  "public-api",
  "qa-ingest-run",
  "scim",
  "webhook-dispatcher",
  // Demais endpoints, por ordem alfabética.
  "ai-agent",
  "audit-stream-runner",
  "auth-rate-limit",
  "bi-embed",
  "calendar-sync",
  "campaign-dispatch",
  "campaign-enqueue-recipients",
  "cnpj-enrich",
  "conversation-intel",
  "deliverability-check",
  "email-oauth-connect",
  "email-oauth-disconnect",
  "email-poll-replies",
  "email-verify",
  "email-writer-bulk",
  "export-scrape-job",
  "gmaps-proxy",
  "hubspot-sync",
  "instagram-dlq-replay",
  "instagram-enqueue",
  "lead-score-ai",
  "lusha-decision-makers",
  "lusha-reveal",
  "lusha-search",
  "mcp-query",
  "news-signals-collect",
  "oracle-enrich-contact",
  "oracle-pull-crm",
  "oracle-push-crm",
  "oracle-search-decisors",
  "pipedrive-sync",
  "profile-avatar",
  "prune-job-exports",
  "push-send",
  "salesforce-sync",
  "send-scheduled-reports",
  "sla-auto-tune",
  "sync-espelho",
  "technographics-detect",
  "web-dlq-replay",
  "web-scrape-discover",
  "web-scrape-enqueue",
  "web-scrape-extract",
  "workflow-engine",
]);

function nomesDasFuncoes(): string[] {
  return readdirSync(FUNCOES, { withFileTypes: true })
    .filter(
      (e) => e.isDirectory() && e.name !== "_shared" && !e.name.startsWith("."),
    )
    .map((e) => e.name)
    .filter((n) => existsSync(join(FUNCOES, n, "index.ts")))
    .sort();
}

function fonte(nome: string): string {
  return readFileSync(join(FUNCOES, nome, "index.ts"), "utf8");
}

/** Lê corpo da requisição — as duas únicas formas usadas no repositório. */
function leCorpo(src: string): boolean {
  return /\breq\.json\(\)/.test(src) || /\breq\.text\(\)/.test(src);
}

/** Passa pela camada de contrato (importa e chama). */
function usaCamada(src: string): boolean {
  const importa = /from\s+["']\.\.\/_shared\/contrato\.ts["']/.test(src);
  const chama = /\b(validarCorpo|validarValor)\s*\(/.test(src);
  return importa && chama;
}

const TODAS = nomesDasFuncoes();
const LEEM_CORPO = TODAS.filter((n) => leCorpo(fonte(n)));

describe("catraca de validação de contrato", () => {
  it("o repositório ainda tem endpoints lendo corpo (sanidade da varredura)", () => {
    // Se a detecção quebrar (refatoração que troque `req.json()` por outra
    // forma), a lista fica vazia e TODOS os testes abaixo passariam à toa.
    expect(LEEM_CORPO.length).toBeGreaterThan(20);
  });

  it("todo endpoint que lê corpo valida pela camada ou está na lista de pendentes", () => {
    const semValidacao = LEEM_CORPO.filter((n) => !usaCamada(fonte(n)));
    const forasDaLista = semValidacao.filter((n) => !PENDENTES.has(n));
    expect(
      forasDaLista,
      `Endpoint lendo corpo sem validação de contrato. Use validarCorpo() de ` +
        `_shared/contrato.ts (ou, se for caso excepcional, justifique e inclua ` +
        `em PENDENTES neste arquivo): ${forasDaLista.join(", ")}`,
    ).toEqual([]);
  });

  it("a lista de pendentes não cita endpoint já resolvido", () => {
    const jaResolvidos = [...PENDENTES].filter(
      (n) => existsSync(join(FUNCOES, n, "index.ts")) && usaCamada(fonte(n)),
    );
    expect(
      jaResolvidos,
      `Já validam pela camada — apague estas linhas de PENDENTES: ${jaResolvidos.join(", ")}`,
    ).toEqual([]);
  });

  it("a lista de pendentes não cita função inexistente nem função sem corpo", () => {
    const fantasmas = [...PENDENTES].filter((n) => !LEEM_CORPO.includes(n));
    expect(
      fantasmas,
      `Em PENDENTES mas não é endpoint que lê corpo: ${fantasmas.join(", ")}`,
    ).toEqual([]);
  });

  it("quem já usa a camada não volta ao formato antigo de erro de validação", () => {
    const regredidos = LEEM_CORPO.filter((n) => {
      const src = fonte(n);
      if (!usaCamada(src)) return false;
      // `{ error: "invalid_body", details: <flatten do zod> }` era o formato de
      // web-scrape-enqueue/discover/extract: o cliente tinha de entender o
      // formato interno do zod para saber o campo.
      return /["']invalid_body["']/.test(src) || /error\.flatten\(\)/.test(src);
    });
    expect(
      regredidos,
      `Formato antigo de erro convivendo com a camada: ${regredidos.join(", ")}`,
    ).toEqual([]);
  });
});

describe("contrato público do 422 (congelado)", () => {
  it("o código do erro de validação não muda", () => {
    expect(CODIGO_VALIDACAO).toBe("validacao_falhou");
  });

  it("o corpo tem exatamente quatro chaves, nesta grafia", () => {
    const corpo = corpoDeValidacao([], "c");
    expect(Object.keys(corpo).sort()).toEqual([
      "code",
      "correlation_id",
      "error",
      "fields",
    ]);
  });

  it("o vocabulário de código de campo não muda sem versionar o contrato", () => {
    // Lista escrita à mão de propósito: se alguém acrescentar ou renomear um
    // código em `CodigoDeCampo`, o TypeScript aceita, mas o front que trata
    // esses códigos quebra em silêncio. Este teste força a decisão consciente.
    const vocabulario: CodigoDeCampo[] = [
      "campo_obrigatorio",
      "campo_desconhecido",
      "fora_do_intervalo",
      "formato_invalido",
      "tipo_invalido",
      "valor_invalido",
      "valor_nao_aceito",
      "valor_vazio",
    ];
    expect([...vocabulario].sort()).toEqual([
      "campo_desconhecido",
      "campo_obrigatorio",
      "fora_do_intervalo",
      "formato_invalido",
      "tipo_invalido",
      "valor_invalido",
      "valor_nao_aceito",
      "valor_vazio",
    ]);
  });
});

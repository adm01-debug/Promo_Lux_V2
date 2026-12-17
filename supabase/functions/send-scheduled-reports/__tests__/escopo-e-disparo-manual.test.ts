// Teste estrutural do envio de relatorios agendados (etapa 143 / G30-1).
//
// Duas garantias que nao dao para checar em teste de unidade comum, porque o
// `index.ts` e orquestracao de IO com o client de service_role:
//
//  1. ISOLAMENTO: `collectMetrics` consulta companies/deals/campaign_events com
//     service_role, que ignora RLS. Sem `.eq("organization_id", ...)` em TODA
//     consulta, o e-mail de um cliente leva o total do banco inteiro. Era o
//     estado antes desta etapa.
//  2. DONO: o disparo manual aceita o JWT do usuario; como o processamento
//     tambem roda com service_role, o dono do agendamento tem de ser conferido
//     no codigo -- a policy nao protege nada nesse caminho.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

function bloco(de: string, ate: string): string {
  const inicio = fonte.indexOf(de);
  const fim = fonte.indexOf(ate, inicio + de.length);
  expect(inicio, `"${de}" mudou de lugar`).toBeGreaterThan(-1);
  expect(fim, `"${ate}" mudou de lugar`).toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

const metricas = () => bloco("async function collectMetrics(", "function buildEmail(");
const manual = () => bloco("if (authedUserId) {", "const { data: reports, error }");

describe("send-scheduled-reports: numeros isolados por organizacao", () => {
  it("toda consulta de metrica filtra por organization_id", () => {
    const corpo = metricas();
    const tabelas = [...corpo.matchAll(/\.from\("([a-z_]+)"\)/g)].map((m) => m[1]);
    expect(tabelas).toEqual(["companies", "deals", "companies", "companies", "deals", "campaign_events"]);

    const filtros = corpo.match(/\.eq\("organization_id", org\)/g) ?? [];
    expect(
      filtros.length,
      "cada .from() de metrica precisa do seu .eq(organization_id)",
    ).toBe(tabelas.length);
  });

  it("agendamento sem organizacao nao envia", () => {
    const corpo = bloco("async function processReport(", "Deno.serve(");
    expect(corpo).toContain("if (!r.organization_id) {");
    const guarda = corpo.slice(corpo.indexOf("if (!r.organization_id) {"));
    // A-062: a guarda ficou maior porque agora registra o pulo antes de sair.
    const corpoDaGuarda = guarda.slice(0, guarda.indexOf("\n  }\n") + 1);
    expect(corpoDaGuarda).toContain('status: "skipped"');
    expect(corpoDaGuarda).toContain("registrarPuloDoRelatorio(");
    // A guarda vem antes de qualquer consulta ou reserva de periodo.
    expect(corpo.indexOf("if (!r.organization_id) {")).toBeLessThan(corpo.indexOf('.from("email_accounts")'));
  });

  it("a conta remetente continua presa a organizacao do agendamento", () => {
    const corpo = bloco('.from("email_accounts")', "const account =");
    expect(corpo).toContain('.eq("organization_id", r.organization_id)');
    expect(corpo).not.toContain('.eq("user_id", r.user_id)');
  });
});

describe("send-scheduled-reports: disparo manual", () => {
  it("exige JWT de usuario quando nao e cron e recusa sem Authorization", () => {
    const porta = bloco("const isCron = isCronAuthorized(req);", "let reportId");
    expect(porta).toContain("anonClient.auth.getUser()");
    expect(porta).toContain('json(req, { error: "unauthorized" }, 401)');
  });

  it("recusa disparo em lote por usuario e confere o dono do agendamento", () => {
    const corpo = manual();
    expect(corpo).toContain('json(req, { error: "report_id_obrigatorio" }, 400)');
    expect(corpo).toContain("user_id !== authedUserId");
    expect(corpo).toContain('json(req, { error: "forbidden" }, 403)');
    expect(corpo).toContain('json(req, { error: "report_not_found" }, 404)');
  });

  it("nao usa a anon key como credencial de disparo", () => {
    // SUPABASE_ANON_KEY serve para montar o client que valida o JWT; nao pode
    // aparecer como chave aceita pelo portao de cron.
    expect(fonte).not.toMatch(/isCronAuthorized\(req,\s*\{\s*allowAnon:\s*true/);
  });
});

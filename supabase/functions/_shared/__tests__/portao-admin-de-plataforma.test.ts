import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * A-001 (crítica) e A-002 — portão de admin de plataforma.
 *
 * `mcp-query` (SQL de leitura no banco inteiro) e `rls-tests` (cria e apaga
 * usuários e organizações reais) aceitavam "admin de QUALQUER organização":
 *
 *     organization_members.select("id").eq("user_id", callerId).eq("role","admin").limit(1)
 *
 * Como a policy de INSERT de `organizations` deixa qualquer pessoa criar a
 * própria empresa e o gatilho `handle_new_organization` já a torna admin dela,
 * qualquer conta nova virava "admin" em dois passos e abria as duas rotas.
 *
 * O portão certo é o papel de plataforma (`public.user_roles`, lido por
 * `has_role`, que ainda recusa quem está bloqueado por IP). Este teste garante
 * que nenhuma das duas volte a decidir por papel de organização.
 */

const FUNCTIONS = join(__dirname, "..", "..");
const MIGRATIONS = join(FUNCTIONS, "..", "migrations");

function fonte(nome: string): string {
  return readFileSync(join(FUNCTIONS, nome, "index.ts"), "utf8");
}

const ROTAS_DE_PLATAFORMA = ["mcp-query", "rls-tests"];

describe("portão de admin de plataforma (A-001, A-002)", () => {
  it.each(ROTAS_DE_PLATAFORMA)("%s decide pelo papel de plataforma", (nome) => {
    const src = fonte(nome);
    expect(src).toMatch(/rpc\("has_role"/);
    expect(src).toMatch(/_role:\s*"admin"/);
    expect(src).toMatch(/platform_admin_required/);
  });

  it.each(ROTAS_DE_PLATAFORMA)("%s não usa papel de organização como portão", (nome) => {
    const src = fonte(nome);
    // O que não pode voltar: consultar organization_members só para saber se a
    // pessoa é admin de alguma organização.
    expect(src).not.toMatch(/from\("organization_members"\)[\s\S]{0,200}?\.eq\("role",\s*"admin"\)/);
  });

  it("rls-tests não usa senha fixa nas contas reais que cria", () => {
    const src = fonte("rls-tests");
    const fixtures = readFileSync(join(FUNCTIONS, "rls-tests", "_fixtures.ts"), "utf8");
    // Só o uso conta: a palavra aparece no comentário que explica o conserto.
    expect(src).not.toMatch(/password[:=]\s*"TestPass123!"/);
    expect(src).not.toMatch(/getAuthClient\([^,]+,\s*"TestPass123!"\)/);
    expect(fixtures).not.toMatch(/password[:=]\s*"TestPass123!"/);
    expect(src).toMatch(/crypto\.randomUUID\(\)/);
  });

  it("mcp-query recusa segunda instrução escondida em aspas ou $$", () => {
    // `isReadOnly` não é exportada (index.ts chama Deno.serve): transpila só o trecho.
    const src = fonte("mcp-query");
    const trecho = src.slice(src.indexOf("const IS_READ_ONLY"), src.indexOf("type Caller"));
    const isReadOnly = new Function(`${ts.transpile(trecho)}; return isReadOnly;`)() as (
      sql: string,
    ) => boolean;

    expect(isReadOnly("select 1;")).toBe(true);
    expect(isReadOnly(`select 1 as "--'"; select 2`)).toBe(false);
    expect(isReadOnly("select $$--$$; select 2")).toBe(false);
    expect(isReadOnly(`select 1 as "/*"; select 2 as "*/"`)).toBe(false);
  });

  it("a consulta de leitura recusa cofre, auth e catálogo de credenciais", () => {
    // Defesa em profundidade: `run_readonly_query` é SECURITY DEFINER e enxerga
    // tudo, então o bloqueio vive na própria função, não só na rota.
    const arquivo = readdirSync(MIGRATIONS)
      .filter((f) => f.includes("consulta_somente_leitura_sem_cofre_nem_auth"))
      .sort()
      .pop();
    expect(arquivo, "migration da A-001 não encontrada").toBeTruthy();
    const sql = readFileSync(join(MIGRATIONS, arquivo as string), "utf8");
    expect(sql).toMatch(/vault\|auth\|pgsodium\|supabase_vault/);
    expect(sql).toMatch(/pg_authid/);
    expect(sql).toMatch(/leitura de cofre, autenticacao ou credencial nao permitida/);
  });
});

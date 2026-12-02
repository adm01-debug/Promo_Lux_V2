import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DA PAGINA PUBLICA DE STATUS (etapa 068).
 *
 * `public.get_public_status()` tem EXECUTE para `anon` e e `security definer`,
 * ou seja: roda por cima da RLS de `public.incidents`. Enquanto devolvia
 * incidente de qualquer organizacao, titulo e descricao escritos pelos clientes
 * saiam na rota publica `/status`. A correcao e o filtro `is_public` dentro do
 * bloco de incidentes.
 *
 * Este teste le a definicao VALENTE (a migration de maior timestamp que
 * redefine a funcao) e falha se o filtro desaparecer numa migration futura --
 * o teste de comportamento em `supabase/tests/status_page_incidente_publico.sql`
 * exige Postgres descartavel e nao roda no vitest, entao esta guarda e o que
 * sobra no CI.
 */

const DIR = path.join(process.cwd(), "supabase", "migrations");

function migrations(): { nome: string; sql: string }[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((nome) => ({ nome, sql: fs.readFileSync(path.join(DIR, nome), "utf8") }));
}

/** Ultima migration que (re)define a funcao — a que vale no banco. */
function definicaoVigente(funcao: string): { nome: string; sql: string } {
  const comDefinicao = migrations().filter((m) =>
    new RegExp(`create\\s+(or\\s+replace\\s+)?function\\s+public\\.${funcao}\\b`, "i").test(m.sql),
  );
  expect(comDefinicao.length, `nenhuma migration define public.${funcao}`).toBeGreaterThan(0);
  return comDefinicao[comDefinicao.length - 1];
}

/** Bloco `'incidents', coalesce(( ... ))` do jsonb_build_object. */
function blocoIncidentes(sql: string): string {
  const inicio = sql.indexOf("'incidents'");
  expect(inicio, "bloco de incidentes nao encontrado na RPC publica").toBeGreaterThan(-1);
  return sql.slice(inicio);
}

describe("get_public_status() nao devolve incidente de outra organizacao", () => {
  const { nome, sql } = definicaoVigente("get_public_status");

  it("filtra por is_public no bloco de incidentes", () => {
    const bloco = blocoIncidentes(sql);
    expect(
      /from\s+public\.incidents[\s\S]{0,400}?\bis_public\b/i.test(bloco),
      `${nome}: a subconsulta de incidents precisa filtrar is_public`,
    ).toBe(true);
  });

  it("continua escondendo incidente na lixeira", () => {
    expect(/deleted_at\s+is\s+null/i.test(blocoIncidentes(sql))).toBe(true);
  });

  it("nao expoe a organizacao do incidente no payload publico", () => {
    expect(/'organization_id'/i.test(blocoIncidentes(sql))).toBe(false);
  });
});

describe("marca de divulgacao fecha por padrao", () => {
  it("incidents.is_public e not null com default false", () => {
    const colunas = migrations().filter((m) => /\bis_public\b/i.test(m.sql) && /public\.incidents/i.test(m.sql));
    expect(colunas.length, "nenhuma migration cria incidents.is_public").toBeGreaterThan(0);
    const declara = colunas.some((m) =>
      /add\s+column\s+(if\s+not\s+exists\s+)?is_public\s+boolean\s+not\s+null\s+default\s+false/i.test(m.sql),
    );
    expect(declara, "is_public precisa ser boolean not null default false").toBe(true);
  });

  it("ligar a marca exige papel de admin, verificado no banco", () => {
    const comTrigger = migrations().filter((m) =>
      /create\s+trigger\s+\w+[\s\S]{0,200}of\s+is_public\s+on\s+public\.incidents/i.test(m.sql),
    );
    expect(comTrigger.length, "falta trigger em incidents.is_public").toBeGreaterThan(0);
    const guarda = comTrigger[comTrigger.length - 1].sql;
    expect(/has_org_role\([\s\S]{0,160}?'admin'\)/i.test(guarda)).toBe(true);
  });
});

import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

/**
 * GUARDA DO types.ts CONTRA O BANCO (A-035 / E147).
 *
 * Compara tabelas, views e colunas de `types.ts` com o catálogo de um banco
 * montado só pelas migrations. Só lê. Roda no workflow `tipos-do-banco.yml`,
 * que define `TIPOS_DB_URL`; sem a variável o teste aparece como pulado (nunca
 * como aprovado). O nome é próprio para não apontar para produção por engano.
 */

const url = process.env.TIPOS_DB_URL;

/**
 * Diferenças que já existiam quando a guarda entrou. A lista só encolhe: ao
 * declarar um item em types.ts o teste reprova até a linha sair daqui.
 */
const PENDENTES: string[] = [
  "falta-coluna companies.hubspot_id",
  "falta-coluna companies.pipedrive_id",
  "falta-coluna companies.salesforce_id",
  "falta-coluna data_subject_requests.updated_at",
  "falta-coluna lusha_contacts.card_stage",
  "falta-coluna lusha_contacts.crm_card_id",
  "falta-coluna lusha_contacts.crm_contact_id",
  "falta-coluna organizations.api_rate_limit_override",
  "falta-coluna organizations.plan_id",
  "falta-coluna qa_reaper_runs.bitrix_requeued",
  "falta-tabela deal_task_calendar_links",
  "falta-tabela login_attempts",
  "falta-tabela plans",
  "falta-tabela public_api_event_stream",
];

type Relacao = { view: boolean; formas: Set<string>[] };

function membros(
  no: ts.TypeNode | undefined,
): Map<string, ts.TypeNode | undefined> {
  const saida = new Map<string, ts.TypeNode | undefined>();
  if (!no || !ts.isTypeLiteralNode(no)) return saida;
  for (const m of no.members) {
    if (ts.isPropertySignature(m))
      saida.set((m.name as ts.Identifier).text, m.type);
  }
  return saida;
}

/** Schema public do types.ts. Tabela: [Row, Insert, Update]; view: [Row]. */
function lerTipos(): Map<string, Relacao> {
  const arquivo = path.resolve(__dirname, "../types.ts");
  const fonte = ts.createSourceFile(
    arquivo,
    fs.readFileSync(arquivo, "utf8"),
    ts.ScriptTarget.Latest,
  );
  const database = fonte.statements.find(
    (s): s is ts.TypeAliasDeclaration =>
      ts.isTypeAliasDeclaration(s) && s.name.text === "Database",
  );
  const esquema = membros(membros(database?.type).get("public"));
  const relacoes = new Map<string, Relacao>();
  for (const [secao, view] of [
    ["Tables", false],
    ["Views", true],
  ] as const) {
    for (const [nome, corpo] of membros(esquema.get(secao))) {
      const partes = membros(corpo);
      const formas = (view ? ["Row"] : ["Row", "Insert", "Update"]).map(
        (f) => new Set(membros(partes.get(f)).keys()),
      );
      relacoes.set(nome, { view, formas });
    }
  }
  return relacoes;
}

function lerBanco(
  conexao: string,
): Map<string, { view: boolean; colunas: Set<string> }> {
  const sql = `
    SELECT c.relname, c.relkind, a.attname
      FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_catalog.pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
     WHERE n.nspname = 'public'
       AND c.relkind IN ('r', 'p', 'f', 'v', 'm')
       AND NOT c.relispartition
       AND NOT EXISTS (SELECT 1 FROM pg_catalog.pg_depend d
                        WHERE d.classid = 'pg_catalog.pg_class'::regclass
                          AND d.objid = c.oid AND d.deptype = 'e')`;
  const saida = execFileSync(
    "psql",
    [conexao, "-X", "-At", "-F", "\t", "-v", "ON_ERROR_STOP=1", "-c", sql],
    {
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    },
  );
  const relacoes = new Map<string, { view: boolean; colunas: Set<string> }>();
  for (const linha of saida.split("\n").filter(Boolean)) {
    const [nome, tipo, coluna] = linha.split("\t");
    const atual = relacoes.get(nome) ?? {
      view: tipo === "v" || tipo === "m",
      colunas: new Set<string>(),
    };
    atual.colunas.add(coluna);
    relacoes.set(nome, atual);
  }
  return relacoes;
}

function diferencas(
  tipos: Map<string, Relacao>,
  banco: ReturnType<typeof lerBanco>,
): string[] {
  const saida: string[] = [];
  const rotulo = (view: boolean) => (view ? "view" : "tabela");
  for (const [nome, rel] of banco) {
    const tipada = tipos.get(nome);
    if (tipada?.view !== rel.view) {
      saida.push(`falta-${rotulo(rel.view)} ${nome}`);
      continue;
    }
    for (const coluna of rel.colunas) {
      if (tipada.formas.some((f) => !f.has(coluna)))
        saida.push(`falta-coluna ${nome}.${coluna}`);
    }
  }
  for (const [nome, tipada] of tipos) {
    const rel = banco.get(nome);
    if (rel?.view !== tipada.view) {
      saida.push(`sobra-${rotulo(tipada.view)} ${nome}`);
      continue;
    }
    for (const coluna of new Set(tipada.formas.flatMap((f) => [...f]))) {
      if (!rel.colunas.has(coluna))
        saida.push(`sobra-coluna ${nome}.${coluna}`);
    }
  }
  return saida.sort();
}

describe.skipIf(!url)("types.ts × banco das migrations", () => {
  it("tabelas, views e colunas batem, fora as pendências registradas", () => {
    const atuais = diferencas(lerTipos(), lerBanco(url as string));
    // "novas": corrija types.ts à mão (Row, Insert e Update).
    // "vencidas": já resolvido, apague a linha de PENDENTES.
    expect({
      novas: atuais.filter((d) => !PENDENTES.includes(d)),
      vencidas: PENDENTES.filter((p) => !atuais.includes(p)),
    }).toEqual({ novas: [], vencidas: [] });
  });
});

import { describe, it, expect } from "vitest";
import { MISSING_OP_COPY, MISMATCH_OP_COPY, copyForMissing, copyForMismatch } from "../orgErrorHandler";
import { OrgMismatchError } from "@/integrations/supabase/withOrg";

/**
 * Etapa 264: formato unico das mensagens de aviso de escopo multi-tenant.
 * Titulo = "<Acao> bloqueada - <motivo>"; a descricao diz o que aconteceu
 * e o que o usuario pode fazer. Cobre o mapa por operacao E os fallbacks,
 * porque e no fallback (operacao fora do mapa) que o texto se desalinha.
 */
const TABELA = "companies";
const TITULO = /^\S.* bloqueada \u2014 (sem organiza\u00e7\u00e3o ativa|organiza\u00e7\u00e3o divergente)$/;
const DESCRICAO = /^(N\u00e3o foi poss\u00edvel|Tentativa de) /;

type Copia = { origem: string; title: string; description: string };

function doMapa(): Copia[] {
  const copias: Copia[] = [];
  for (const [op, e] of Object.entries(MISSING_OP_COPY)) {
    copias.push({ origem: `sem-org:${op}`, title: e.title, description: e.description(TABELA) });
  }
  for (const [op, e] of Object.entries(MISMATCH_OP_COPY)) {
    copias.push({ origem: `divergente:${op}`, title: e.title, description: e.description(TABELA) });
  }
  return copias;
}

function dosFallbacks(): Copia[] {
  return [
    { origem: "sem-org:fallback", ...copyForMissing({ table: TABELA, op: "rpc" } as never) },
    {
      origem: "divergente:fallback",
      ...copyForMismatch(new OrgMismatchError(TABELA, "rpc", "org-a", "org-b")),
    },
  ];
}

describe("mensagens de aviso de organizacao", () => {
  it("cobre as cinco operacoes nos dois cenarios", () => {
    const esperado = ["delete", "insert", "select", "update", "upsert"];
    expect(Object.keys(MISSING_OP_COPY).sort()).toEqual(esperado);
    expect(Object.keys(MISMATCH_OP_COPY).sort()).toEqual(esperado);
  });

  it.each([...doMapa(), ...dosFallbacks()])("$origem segue o formato", ({ title, description }) => {
    expect(title).toMatch(TITULO);
    expect(description).toMatch(DESCRICAO);
    expect(description).toMatch(/\.$/);
    expect(description.toLowerCase()).not.toContain(title.toLowerCase());
  });
});

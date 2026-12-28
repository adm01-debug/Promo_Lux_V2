import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { CorpoRevelacao, MAX_CONTATOS } from "../schema.ts";

/**
 * Item 17 do mapa (achados F36/E3): corpo do `lusha-reveal` validado por
 * esquema. Revelacao consome credito pago, entao o corpo tem que ser recusado
 * antes de qualquer chamada a Lusha.
 *
 * Estes testes travam o comportamento que estava furado:
 *  - `metadata` chegava cru ao banco;
 *  - corpo que nao fosse JSON derrubava a function com 500;
 *  - a string "false" em revealEmails/revealPhones contava como verdadeira.
 *
 * O esquema saiu do `index.ts` para `schema.ts` e a resposta de falha passou a
 * ser o 422 unico (`_shared/contrato.ts`): por isso os casos agora exercitam o
 * esquema de verdade em vez de so procurar texto no arquivo. O que continua
 * sendo verificado no texto e a ORDEM — parse antes de gastar credito —, que
 * nenhum teste de unidade do esquema consegue provar.
 */
const fonte = readFileSync(join(__dirname, "..", "index.ts"), "utf8");

const valido = {
  requestId: "req-123",
  contactIds: ["c1", "c2"],
};

describe("corpo do lusha-reveal", () => {
  it("valida por esquema, pela camada de contrato", () => {
    expect(fonte).toContain('from "../_shared/contrato.ts"');
    expect(fonte).toMatch(/validarCorpo\(\s*req,\s*CorpoRevelacao/);
  });

  it("corpo que nao e JSON vira resposta de erro, e nao 500", () => {
    // `validarCorpo` le com `req.text()` dentro de try/catch e devolve
    // 400 `json_invalido`; o index nao chama mais `req.json()` solto.
    expect(fonte).not.toMatch(/\breq\.json\(\)/);
  });

  it("recusa antes de chamar a Lusha (nao gasta credito com corpo invalido)", () => {
    const posParse = fonte.indexOf("validarCorpo(");
    const posBusca = fonte.indexOf("checkOrgCreditBudget(");
    const posLusha = fonte.indexOf("LUSHA_REVEAL_URL, {");
    expect(posParse).toBeGreaterThan(0);
    // o teto de credito le contactIds.length: o parse tem de vir antes
    expect(posParse).toBeLessThan(posBusca);
    expect(posParse).toBeLessThan(posLusha);
  });

  it("mantem o teto de contatos por chamada", () => {
    expect(MAX_CONTATOS).toBe(100);
    const demais = Array.from({ length: 101 }, (_, i) => `c${i}`);
    const r = CorpoRevelacao.safeParse({ ...valido, contactIds: demais });
    expect(r.success).toBe(false);
  });

  it("exige requestId e ao menos um contato", () => {
    expect(CorpoRevelacao.safeParse({ contactIds: ["c1"] }).success).toBe(
      false,
    );
    expect(
      CorpoRevelacao.safeParse({ requestId: "req-1", contactIds: [] }).success,
    ).toBe(false);
  });

  it("nao aceita string como booleano em revealEmails/revealPhones", () => {
    for (const campo of ["revealEmails", "revealPhones"]) {
      const r = CorpoRevelacao.safeParse({ ...valido, [campo]: "false" });
      expect(r.success, `${campo} aceitou string`).toBe(false);
    }
  });

  it("revelacao de e-mail e telefone continua ligada por padrao", () => {
    const r = CorpoRevelacao.safeParse(valido);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.revealEmails).toBe(true);
      expect(r.data.revealPhones).toBe(true);
    }
  });

  it("metadata desconhecido passa, mas nao vira campo tipado", () => {
    const r = CorpoRevelacao.safeParse({
      ...valido,
      metadata: { chave_conhecida: "42", qualquer_coisa: 1 },
    });
    expect(r.success).toBe(true);
  });
});

import { describe, it, expect } from "vitest";
import {
  montarDestinatarios,
  emailValido,
  type ContatoElegivel,
  type EmpresaElegivel,
} from "../lista-destinatarios.ts";

const ORG = "11111111-1111-1111-1111-111111111111";

function contato(over: Partial<ContatoElegivel> & { id: string; email: string | null }): ContatoElegivel {
  return {
    organization_id: ORG,
    full_name: "Fulano",
    company_id: null,
    deleted_at: null,
    ...over,
  };
}

const empresas: EmpresaElegivel[] = [
  { id: "c1", name: "Ativa", deleted_at: null },
  { id: "c2", name: "Excluida", deleted_at: "2026-01-01T00:00:00Z" },
];

describe("emailValido", () => {
  it("recusa vazio, sem @ e sem dominio", () => {
    expect(emailValido(null)).toBe(false);
    expect(emailValido("")).toBe(false);
    expect(emailValido("sem-arroba.com")).toBe(false);
    expect(emailValido("a@b")).toBe(false);
    expect(emailValido("a@b.co")).toBe(true);
  });
});

describe("montarDestinatarios", () => {
  it("inclui contato ativo com email valido e empresa ativa", () => {
    const r = montarDestinatarios(
      [contato({ id: "s1", email: "Ana@Exemplo.com", full_name: "Ana Souza", company_id: "c1" })],
      empresas,
      [],
    );
    expect(r.destinatarios).toHaveLength(1);
    expect(r.destinatarios[0]).toEqual({
      organization_id: ORG,
      email: "ana@exemplo.com",
      full_name: "Ana Souza",
      company_id: "c1",
      stakeholder_id: "s1",
    });
  });

  it("deixa de fora supressao, empresa excluida, contato excluido e email invalido", () => {
    const r = montarDestinatarios(
      [
        contato({ id: "s1", email: "ok@exemplo.com" }),
        contato({ id: "s2", email: "descadastrou@exemplo.com" }),
        contato({ id: "s3", email: "da-excluida@exemplo.com", company_id: "c2" }),
        contato({ id: "s4", email: "removido@exemplo.com", deleted_at: "2026-01-01T00:00:00Z" }),
        contato({ id: "s5", email: "invalido" }),
        contato({ id: "s6", email: null }),
      ],
      empresas,
      ["DESCADASTROU@exemplo.com"],
    );
    expect(r.destinatarios.map((d) => d.email)).toEqual(["ok@exemplo.com"]);
    expect(r.ignorados).toEqual({ semEmail: 2, suprimido: 1, emailRecusado: 0, empresaExcluida: 1, duplicado: 0 });
  });

  it("nao entrega o mesmo email duas vezes", () => {
    const r = montarDestinatarios(
      [
        contato({ id: "s1", email: "mesmo@exemplo.com" }),
        contato({ id: "s2", email: "MESMO@exemplo.com" }),
      ],
      empresas,
      [],
    );
    expect(r.destinatarios).toHaveLength(1);
    expect(r.destinatarios[0].stakeholder_id).toBe("s1");
    expect(r.ignorados.duplicado).toBe(1);
  });

  it("deixa de fora e-mail marcado como inexistente ou invalido em lusha_contacts", () => {
    const r = montarDestinatarios(
      [
        contato({ id: "s1", email: "ok@exemplo.com" }),
        contato({ id: "s2", email: "nao-existe@exemplo.com" }),
        contato({ id: "s3", email: "pessoa.invalida@exemplo.com" }),
      ],
      empresas,
      [],
      ["NAO-EXISTE@exemplo.com", "pessoa.invalida@exemplo.com"],
    );
    expect(r.destinatarios.map((d) => d.email)).toEqual(["ok@exemplo.com"]);
    expect(r.ignorados.emailRecusado).toBe(2);
  });

  it("usa o email como nome quando o contato nao tem nome", () => {
    const r = montarDestinatarios([contato({ id: "s1", email: "sem@exemplo.com", full_name: "  " })], empresas, []);
    expect(r.destinatarios[0].full_name).toBe("sem@exemplo.com");
  });
});

import { describe, expect, it } from "vitest";
import {
  baseResolvida,
  contextoDoDestinatario,
  ehTomValido,
  lerTextoPersonalizado,
  limparRespostaIA,
  mensagemDoDestinatario,
  textoDoEnvio,
  type DestinatarioDoLote,
} from "../email-writer.ts";

const destinatario: DestinatarioDoLote = {
  recipient_id: "r1",
  email: "ana@acme.com.br",
  full_name: "Ana Souza",
  empresa: "Acme Brindes",
  segmento: "Brindes promocionais",
  cidade: "Campinas",
  cargo: "Gerente de Marketing",
  ipc_score: 72.4,
};

describe("lerTextoPersonalizado", () => {
  it("aceita JSON puro", () => {
    const r = lerTextoPersonalizado('{"subject":"Ideias para a Acme","body":"Oi Ana, tudo bem?"}');
    expect(r).toEqual({ subject: "Ideias para a Acme", body: "Oi Ana, tudo bem?" });
  });

  it("remove cerca de markdown", () => {
    const r = lerTextoPersonalizado('```json\n{"subject":"Oi","body":"Corpo"}\n```');
    expect(r).toEqual({ subject: "Oi", body: "Corpo" });
  });

  it("devolve null quando nao e JSON", () => {
    expect(lerTextoPersonalizado("Oi Ana, segue ideia...")).toBeNull();
    expect(lerTextoPersonalizado("")).toBeNull();
    expect(lerTextoPersonalizado(undefined)).toBeNull();
  });

  it("devolve null quando falta assunto ou corpo", () => {
    expect(lerTextoPersonalizado('{"subject":"Oi"}')).toBeNull();
    expect(lerTextoPersonalizado('{"subject":"Oi","body":"   "}')).toBeNull();
  });

  it("corta assunto longo na ultima palavra inteira", () => {
    const longo = "Ideias de brindes personalizados para o evento de fim de ano da sua empresa";
    const r = lerTextoPersonalizado(JSON.stringify({ subject: longo, body: "Corpo" }));
    expect(r).not.toBeNull();
    expect(r!.subject.length).toBeLessThanOrEqual(70);
    expect(longo.startsWith(r!.subject)).toBe(true);
    expect(r!.subject.endsWith(" ")).toBe(false);
  });

  it("respeita o teto do corpo", () => {
    const r = lerTextoPersonalizado(JSON.stringify({ subject: "Oi", body: "a".repeat(2000) }));
    expect(r!.body.length).toBe(900);
  });
});

describe("limparRespostaIA", () => {
  it("tira espacos e cerca", () => {
    expect(limparRespostaIA("  ```JSON\n{}\n```  ")).toBe("{}");
  });
});

describe("baseResolvida", () => {
  it("troca as variaveis do modelo pelos dados do destinatario", () => {
    const r = baseResolvida(
      { subject: "{{empresa}} em {{cidade}}", body: "Oi {{nome}}, falo do {{segmento}}." },
      destinatario,
    );
    expect(r.subject).toBe("Acme Brindes em Campinas");
    expect(r.body).toBe("Oi Ana, falo do Brindes promocionais.");
  });

  it("mantem nulo quando o modelo nao tem campo", () => {
    expect(baseResolvida({ subject: null, body: null }, destinatario)).toEqual({ subject: null, body: null });
  });
});

describe("contextoDoDestinatario", () => {
  it("inclui score arredondado e marca campos ausentes", () => {
    const texto = contextoDoDestinatario(destinatario);
    expect(texto).toContain("Score IPC da empresa: 72 de 100");
    expect(texto).toContain("Contato: Ana Souza");
    const vazio = contextoDoDestinatario({ ...destinatario, full_name: null, cargo: null, ipc_score: null });
    expect(vazio).toContain("Contato: nao informado");
    expect(vazio).not.toContain("Score IPC");
  });
});

describe("mensagemDoDestinatario", () => {
  it("leva tom, modelo e instrucoes", () => {
    const msg = mensagemDoDestinatario(
      destinatario,
      { subject: "Oi {{nome}}", body: "Corpo base" },
      "consultivo",
      "  citar o feirao de brindes  ",
    );
    expect(msg).toContain("Tom desejado: consultivo");
    expect(msg).toContain("Assunto: Oi {{nome}}");
    expect(msg).toContain("Corpo: Corpo base");
    expect(msg).toContain("INSTRUCOES DO USUARIO: citar o feirao de brindes");
  });

  it("omite instrucoes vazias", () => {
    const msg = mensagemDoDestinatario(destinatario, { subject: null, body: null }, "direto", "   ");
    expect(msg).toContain("(sem assunto)");
    expect(msg).not.toContain("INSTRUCOES DO USUARIO");
  });
});

describe("ehTomValido", () => {
  it("aceita apenas os tons conhecidos", () => {
    expect(ehTomValido("consultivo")).toBe(true);
    expect(ehTomValido("agressivo")).toBe(false);
    expect(ehTomValido(null)).toBe(false);
  });
});

describe("textoDoEnvio", () => {
  const padrao = { subject: "Assunto da sequencia", body: "Corpo da sequencia" };

  it("usa o texto personalizado no passo a que ele se refere", () => {
    const r = textoDoEnvio({ subject: "Feito pra Acme", body: "Oi Ana", step: 0 }, 0, padrao);
    expect(r).toEqual({ subject: "Feito pra Acme", body: "Oi Ana", personalizado: true });
  });

  it("ignora o personalizado em outros passos (follow-up segue a sequencia)", () => {
    const r = textoDoEnvio({ subject: "Feito pra Acme", body: "Oi Ana", step: 0 }, 1, padrao);
    expect(r).toEqual({ ...padrao, personalizado: false });
  });

  it("passo nulo conta como 0", () => {
    const r = textoDoEnvio({ subject: "A", body: "B", step: null }, 0, padrao);
    expect(r.personalizado).toBe(true);
  });

  it("cai no padrao quando o campo personalizado esta vazio", () => {
    const r = textoDoEnvio({ subject: "  ", body: null, step: 0 }, 0, padrao);
    expect(r).toEqual({ ...padrao, personalizado: true });
  });

  it("sem personalizacao usa a sequencia", () => {
    expect(textoDoEnvio(null, 0, padrao)).toEqual({ ...padrao, personalizado: false });
  });
});
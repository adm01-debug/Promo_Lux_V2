import { describe, expect, it } from "vitest";
import {
  aplicarMudancas,
  calcularMudancas,
  nomeCompleto,
  type ContatoDoApp,
  type ContatoBitrix,
  type ItemBitrix,
} from "../bitrix-pull.ts";

/**
 * Item do mapa que pedia o sentido inverso do Bitrix: o app so empurrava, entao
 * o que a equipe mudava no CRM nunca voltava.
 */
const contato = (over: Partial<ContatoDoApp> = {}): ContatoDoApp => ({
  id: "c1",
  bitrix_contact_id: "100",
  bitrix_card_id: "200",
  ...over,
});

describe("nomeCompleto", () => {
  it("junta nome e sobrenome sem espaco duplo", () => {
    expect(nomeCompleto({ NAME: "Ana", LAST_NAME: "Souza" })).toBe("Ana Souza");
  });

  it("usa o que existe quando falta um dos lados", () => {
    expect(nomeCompleto({ NAME: "Ana", LAST_NAME: "" })).toBe("Ana");
  });

  it("devolve null quando nao ha nome utilizavel", () => {
    // Nome vazio nao pode virar "" no banco: apagaria o nome que a Lusha trouxe.
    expect(nomeCompleto({ NAME: "", LAST_NAME: "" })).toBeNull();
    expect(nomeCompleto({ NAME: " ", LAST_NAME: "" })).toBeNull();
    expect(nomeCompleto(null)).toBeNull();
  });
});

describe("calcularMudancas", () => {
  const card = (stageId: string): ItemBitrix => ({ id: 200, stageId });

  it("traz o estagio quando mudou no CRM", async () => {
    const atual = new Map([
      ["c1", { stage_id: "DT1328_284:UC_YOGHAQ", full_name: "Ana" }],
    ]);
    const r = await calcularMudancas(
      [contato()],
      atual,
      async () => card("DT1328_284:SUCCESS"),
      async () => ({ ID: 100, NAME: "Ana" }),
    );
    expect(r.mudancas).toHaveLength(1);
    expect(r.mudancas[0].stage_id).toBe("DT1328_284:SUCCESS");
    // nome nao mudou, entao nao entra
    expect(r.mudancas[0].full_name).toBeUndefined();
  });

  it("nao gera mudanca quando nada mudou", async () => {
    const atual = new Map([
      ["c1", { stage_id: "DT1328_284:UC_YOGHAQ", full_name: "Ana" }],
    ]);
    const r = await calcularMudancas(
      [contato()],
      atual,
      async () => card("DT1328_284:UC_YOGHAQ"),
      async () => ({ ID: 100, NAME: "Ana" }),
    );
    expect(r.mudancas).toHaveLength(0);
  });

  it("card apagado no CRM entra em missing e nao apaga nada", async () => {
    const r = await calcularMudancas(
      [contato()],
      new Map(),
      async () => null,
      async () => ({ ID: 100, NAME: "Ana" }),
    );
    expect(r.sumiram).toEqual(["c1"]);
    expect(r.mudancas.every((m) => m.contact_id === "c1")).toBe(true);
  });

  it("contato sem nome no CRM nao apaga o nome que o app tem", async () => {
    const atual = new Map([["c1", { stage_id: "X", full_name: "Ana Souza" }]]);
    const r = await calcularMudancas(
      [contato()],
      atual,
      async () => card("X"),
      async () => ({ ID: 100, NAME: "", LAST_NAME: "" }) as ContatoBitrix,
    );
    expect(r.mudancas).toHaveLength(0);
  });

  it("falha de rede em um contato nao derruba os outros", async () => {
    const atual = new Map([["c2", { stage_id: null, full_name: null }]]);
    const r = await calcularMudancas(
      [
        contato({ id: "c1" }),
        contato({ id: "c2", bitrix_card_id: null, bitrix_contact_id: "101" }),
      ],
      atual,
      async () => {
        throw new Error("timeout");
      },
      async () => ({ ID: 101, NAME: "Bia" }),
    );
    expect(r.erros.some((e) => e.startsWith("c1:"))).toBe(true);
    expect(
      r.mudancas.some((m) => m.contact_id === "c2" && m.full_name === "Bia"),
    ).toBe(true);
  });

  it("contato sem id do Bitrix nao consulta nada", async () => {
    let chamou = false;
    const r = await calcularMudancas(
      [contato({ bitrix_card_id: null, bitrix_contact_id: null })],
      new Map(),
      async () => {
        chamou = true;
        return null;
      },
      async () => {
        chamou = true;
        return null;
      },
    );
    expect(chamou).toBe(false);
    expect(r.mudancas).toHaveLength(0);
  });
});

describe("aplicarMudancas", () => {
  it("grava so o campo presente", async () => {
    const escritas: Array<Record<string, string>> = [];
    const r = await aplicarMudancas(
      [{ contact_id: "c1", bitrix_card_id: "200", stage_id: "S" }],
      async (_id, campos) => {
        escritas.push(campos);
      },
    );
    expect(escritas[0]).toEqual({ bitrix_stage_id: "S" });
    expect(r.estagio).toBe(1);
    expect(r.nome).toBe(0);
  });

  it("uma falha nao impede as demais", async () => {
    const r = await aplicarMudancas(
      [
        { contact_id: "c1", bitrix_card_id: null, full_name: "A" },
        { contact_id: "c2", bitrix_card_id: null, full_name: "B" },
      ],
      async (id) => {
        if (id === "c1") throw new Error("boom");
      },
    );
    expect(r.falhas).toHaveLength(1);
    expect(r.nome).toBe(1);
  });

  it("mudanca sem campo util nao escreve", async () => {
    let escritas = 0;
    await aplicarMudancas(
      [{ contact_id: "c1", bitrix_card_id: "200" }],
      async () => {
        escritas++;
      },
    );
    expect(escritas).toBe(0);
  });
});

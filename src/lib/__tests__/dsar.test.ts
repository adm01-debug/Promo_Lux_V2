import { describe, expect, it } from "vitest";
import { diasDeAtraso, listaDeTexto } from "../dsar";

/**
 * Etapa 142 (achado G33-2): `list_dsar_requests` corta `days_remaining` em
 * zero (`GREATEST(..., 0)`), e o painel aplicava `Math.abs` supondo valor
 * negativo -- pedido vencido ha 15 dias aparecia como "Vencido ha 0 dia(s)".
 * O atraso agora vem de `due_at`, que ja esta no registro.
 */

const AGORA = new Date("2026-12-02T12:00:00Z");

describe("diasDeAtraso (etapa 142)", () => {
  it("pedido vencido ha 15 dias mostra 15", () => {
    expect(diasDeAtraso("2026-11-17T12:00:00Z", AGORA)).toBe(15);
  });

  it("vencido no mesmo dia conta 1 dia quando ja passou do horario", () => {
    expect(diasDeAtraso("2026-12-02T11:00:00Z", AGORA)).toBe(1);
  });

  it("prazo no futuro nao vira atraso negativo", () => {
    expect(diasDeAtraso("2026-12-20T12:00:00Z", AGORA)).toBe(0);
  });

  it("data invalida nao derruba a tela", () => {
    expect(diasDeAtraso("nao e data", AGORA)).toBe(0);
  });
});

/**
 * Item 49: o painel deixou de mandar só e-mail. Instagram e raspagem web só
 * entram no relatório pelo vínculo informado aqui, e um campo em branco precisa
 * virar `undefined` (não filtrar) -- nunca `[]` (filtrar por nada).
 */
describe("listaDeTexto", () => {
  it("devolve undefined para campo em branco", () => {
    expect(listaDeTexto("")).toBeUndefined();
    expect(listaDeTexto("   ")).toBeUndefined();
    expect(listaDeTexto(", ; \n")).toBeUndefined();
  });

  it("quebra por vírgula, ponto e vírgula e linha", () => {
    expect(listaDeTexto("@a, @b;@c\n@d")).toEqual(["@a", "@b", "@c", "@d"]);
  });

  it("mantém a URL inteira sem cortar o ponto e a barra", () => {
    expect(listaDeTexto("https://exemplo.com.br/perfil")).toEqual([
      "https://exemplo.com.br/perfil",
    ]);
  });
});

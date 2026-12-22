import { describe, expect, it } from "vitest";
import { diasDeAtraso, listaDeTexto, resumoDoApagamento } from "../dsar";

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

describe("resumoDoApagamento (A-158)", () => {
  it("lista em PT-BR só os alvos que mudaram", () => {
    const texto = resumoDoApagamento({
      stakeholders: 2,
      campaign_replies: 1,
      satisfaction_responses: 0,
      companies: 3,
      lusha_dm_search_history: 1,
    });
    expect(texto).toContain("2 contato(s)");
    expect(texto).toContain("1 resposta(s) de campanha");
    expect(texto).toContain("3 cadastro(s) de empresa");
    expect(texto).toContain("1 busca(s) de decisor");
    expect(texto).not.toContain("pesquisa");
  });

  it("diz que nao havia nada quando todas as contagens sao zero", () => {
    expect(resumoDoApagamento({ stakeholders: 0 })).toBe(
      "Nada a apagar nesta organização.",
    );
    expect(resumoDoApagamento(null)).toBe("Nada a apagar nesta organização.");
  });

  it("usa a propria chave quando o recibo traz alvo novo", () => {
    expect(resumoDoApagamento({ tabela_nova: 4 })).toContain("4 tabela_nova");
  });
});

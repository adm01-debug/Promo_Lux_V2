import { describe, expect, it } from "vitest";
import { diasDeAtraso } from "../dsar";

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

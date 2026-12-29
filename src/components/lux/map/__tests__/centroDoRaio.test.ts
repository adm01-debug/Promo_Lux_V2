import { describe, expect, it } from "vitest";
import { dentroDoRaio } from "@/lib/geo";

/**
 * E094 / A-107 -- centro do raio escolhido pelo usuario.
 *
 * O mapa deixou de derivar o centro da primeira empresa: o ponto passa a vir
 * do seletor. Estes casos garantem que o recorte acompanha o ponto escolhido,
 * que e o que separa "raio util" de "raio que ignora a escolha".
 */
const CURITIBA = { lat: -25.4284, lng: -49.2733 };
const SAO_PAULO = { lat: -23.5505, lng: -46.6333 };
const PONTA_GROSSA = { lat: -25.0916, lng: -50.1668 };

describe("recorte do raio com centro escolhido", () => {
  it("mantem a empresa dentro do raio de 50 km", () => {
    expect(dentroDoRaio(CURITIBA, PONTA_GROSSA, 50)).toBe(false);
    expect(dentroDoRaio(CURITIBA, PONTA_GROSSA, 250)).toBe(true);
  });

  it("exclui a empresa de Sao Paulo com centro em Curitiba e raio de 50 km", () => {
    expect(dentroDoRaio(CURITIBA, SAO_PAULO, 50)).toBe(false);
  });

  it("inclui a empresa de Sao Paulo com centro em Curitiba e raio de 500 km", () => {
    expect(dentroDoRaio(CURITIBA, SAO_PAULO, 500)).toBe(true);
  });

  it("troca o recorte quando o centro muda", () => {
    const raioKm = 400;
    expect(dentroDoRaio(SAO_PAULO, PONTA_GROSSA, raioKm)).toBe(true);
    expect(dentroDoRaio(CURITIBA, PONTA_GROSSA, raioKm)).toBe(true);
    expect(dentroDoRaio(null, PONTA_GROSSA, raioKm)).toBe(true);
  });

  it("sem centro ou sem raio o filtro fica desligado", () => {
    expect(dentroDoRaio(null, SAO_PAULO, 50)).toBe(true);
    expect(dentroDoRaio(CURITIBA, SAO_PAULO, 0)).toBe(true);
  });
});

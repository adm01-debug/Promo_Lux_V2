import { describe, it, expect } from "vitest";
import { distanciaKm, dentroDoRaio } from "../geo";

describe("distanciaKm", () => {
  it("é zero para o mesmo ponto", () => {
    expect(
      distanciaKm({ lat: -23.55, lng: -46.63 }, { lat: -23.55, lng: -46.63 }),
    ).toBe(0);
  });

  it("acerta São Paulo ↔ Rio de Janeiro (~357 km)", () => {
    const d = distanciaKm(
      { lat: -23.5505, lng: -46.6333 },
      { lat: -22.9068, lng: -43.1729 },
    );
    expect(d).toBeGreaterThan(350);
    expect(d).toBeLessThan(365);
  });

  it("acerta São Paulo ↔ Brasília (~870 km)", () => {
    const d = distanciaKm(
      { lat: -23.5505, lng: -46.6333 },
      { lat: -15.7939, lng: -47.8828 },
    );
    expect(d).toBeGreaterThan(860);
    expect(d).toBeLessThan(880);
  });

  it("é simétrica", () => {
    const a = { lat: -3.7319, lng: -38.5267 };
    const b = { lat: -8.0476, lng: -34.877 };
    expect(distanciaKm(a, b)).toBeCloseTo(distanciaKm(b, a), 10);
  });

  it("não quebra no antimeridiano nem nos polos", () => {
    expect(
      distanciaKm({ lat: 0, lng: 179.9 }, { lat: 0, lng: -179.9 }),
    ).toBeLessThan(25);
    expect(
      Number.isFinite(
        distanciaKm({ lat: 89.9, lng: 0 }, { lat: -89.9, lng: 0 }),
      ),
    ).toBe(true);
  });
});

describe("dentroDoRaio", () => {
  const sp = { lat: -23.5505, lng: -46.6333 };
  const rj = { lat: -22.9068, lng: -43.1729 };

  it("aceita ponto dentro do raio", () => {
    expect(dentroDoRaio(sp, rj, 400)).toBe(true);
  });

  it("recusa ponto fora do raio", () => {
    expect(dentroDoRaio(sp, rj, 100)).toBe(false);
  });

  it("filtro desligado (raio nulo ou zero) aceita tudo", () => {
    expect(dentroDoRaio(sp, rj, null)).toBe(true);
    expect(dentroDoRaio(sp, rj, 0)).toBe(true);
    expect(dentroDoRaio(null, rj, 100)).toBe(true);
  });

  it("é inclusivo na borda", () => {
    const d = distanciaKm(sp, rj);
    expect(dentroDoRaio(sp, rj, d + 0.001)).toBe(true);
  });


  it("com centro em Curitiba e raio de 50 km, São Paulo fica de fora (E094)", () => {
    const curitiba = { lat: -25.4284, lng: -49.2733 };
    const saoPaulo = { lat: -23.5505, lng: -46.6333 };
    const saoJoseDosPinhais = { lat: -25.5347, lng: -49.2061 };

    expect(dentroDoRaio(curitiba, saoPaulo, 50)).toBe(false);
    expect(dentroDoRaio(curitiba, saoJoseDosPinhais, 50)).toBe(true);
    // raio 0 continua sendo "sem limite", isto é, o filtro desligado.
    expect(dentroDoRaio(curitiba, saoPaulo, 0)).toBe(true);
  });
});

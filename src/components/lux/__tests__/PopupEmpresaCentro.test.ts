import { describe, it, expect } from "vitest";
import { popupDaEmpresa } from "../map/popupEmpresa";
import type { CompanyWithCoords } from "../map/MapMarkerIcons";

const empresa: CompanyWithCoords = {
  id: "e1",
  name: "Alfa <b>",
  sector: "Fintech",
  location: "Curitiba, PR",
  email: null,
  phone: null,
  website: null,
  ipc_score: 80,
  enriched: false,
  lat: -25.4284,
  lng: -49.2733,
};

describe("popup da empresa — centro do raio (E094)", () => {
  it("oferece o botão de usar a empresa como centro", () => {
    const html = popupDaEmpresa(empresa, {
      rotuloUsarComoCentro: "Usar como centro do raio",
    });
    expect(html).toContain('data-acao="usar-como-centro"');
    expect(html).toContain("Usar como centro do raio");
  });

  it("continua escapando o nome vindo do banco", () => {
    expect(popupDaEmpresa(empresa)).toContain("Alfa &lt;b&gt;");
  });
});

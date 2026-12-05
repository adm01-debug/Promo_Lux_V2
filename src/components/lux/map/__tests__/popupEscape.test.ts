import { describe, it, expect } from "vitest";
import { popupDaEmpresa } from "../popupEmpresa";

const base = { lat: 0, lng: 0, ipc_score: 50 } as const;

describe("popup do mapa", () => {
  it("escapa nome setor e local", () => {
    const html = popupDaEmpresa({
      ...base,
      name: "<img src=x onerror=alert(1)>",
      sector: "<b>x</b>",
      location: "A & B",
    } as never);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;img");
    expect(html).toContain("A &amp; B");
  });

  it("descarta href javascript:", () => {
    const html = popupDaEmpresa({ ...base, name: "ok", website: "javascript:alert(1)" } as never);
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<a ");
  });

  it("mantem link https valido", () => {
    const html = popupDaEmpresa({ ...base, name: "ok", website: "https://exemplo.com" } as never);
    expect(html).toContain('href="https://exemplo.com"');
    expect(html).toContain("rel=\"noopener noreferrer\"");
  });
});

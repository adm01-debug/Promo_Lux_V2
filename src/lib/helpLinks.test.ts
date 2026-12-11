import { describe, expect, it } from "vitest";
import { HELP_DESTINATIONS } from "./helpLinks";

describe("HELP_DESTINATIONS", () => {
  it("nao aponta para o dominio morto lux-ai.com.br", () => {
    for (const destino of Object.values(HELP_DESTINATIONS)) {
      expect(destino).not.toContain("lux-ai.com.br");
    }
  });

  it("usa o site institucional que responde e o e-mail da Promo", () => {
    expect(HELP_DESTINATIONS.site).toBe("https://promobrindes.com.br/");
    expect(HELP_DESTINATIONS.supportEmail).toContain("mailto:ti@promobrindes.com.br");
  });

  it("aponta a documentacao da API para o OpenAPI da public-api", () => {
    expect(HELP_DESTINATIONS.apiDocs.endsWith("/functions/v1/public-api/openapi.json")).toBe(true);
  });
});

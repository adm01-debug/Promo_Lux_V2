import { describe, expect, it } from "vitest";
import { explicarMotivoDaEntrega } from "../motivoDeEntregaDeWebhook";

describe("explicarMotivoDaEntrega", () => {
  it("explica redirecionamento para a rede interna (A-007)", () => {
    expect(explicarMotivoDaEntrega("Redirecionamento bloqueado (resolve_para_ip_privado) em 169.254.169.254"))
      .toBe("Redirecionamento bloqueado (resolve_para_ip_privado) em 169.254.169.254 — o domínio aponta para um IP de rede interna, não para um site público");
  });

  it("explica tambem a recusa do endereco cadastrado", () => {
    expect(explicarMotivoDaEntrega("URL de destino bloqueada (protocolo_deve_ser_https)"))
      .toContain("precisa começar com https://");
  });

  it("devolve a mensagem intacta quando o motivo nao e conhecido", () => {
    expect(explicarMotivoDaEntrega("HTTP 500")).toBe("HTTP 500");
    expect(explicarMotivoDaEntrega("Falha (motivo_novo_qualquer)")).toBe("Falha (motivo_novo_qualquer)");
  });

  it("trata vazio e nulo", () => {
    expect(explicarMotivoDaEntrega(null)).toBe("");
    expect(explicarMotivoDaEntrega("   ")).toBe("");
  });
});

import { describe, expect, it } from "vitest";

import { motivoDeFalhaAoReiniciar } from "@/hooks/useCircuitBreakers";

describe("motivoDeFalhaAoReiniciar", () => {
  it("traduz a recusa da trava central sem expor login e uid", () => {
    const bruto =
      "Proibido: requer service_role ou administrador da plataforma (login=teste_login, uid=2222)";
    const texto = motivoDeFalhaAoReiniciar(bruto);
    expect(texto).toBe("Só o administrador da plataforma pode reiniciar um disjuntor.");
    expect(texto).not.toContain("login=");
    expect(texto).not.toContain("uid=");
  });

  it("traduz tambem a recusa de EXECUTE do Postgres", () => {
    expect(motivoDeFalhaAoReiniciar("permission denied for function reset_circuit_breaker")).toBe(
      "Só o administrador da plataforma pode reiniciar um disjuntor.",
    );
  });

  it("mantem o motivo original quando a falha nao e de permissao", () => {
    expect(motivoDeFalhaAoReiniciar("Circuit breaker não encontrado: lusha")).toBe(
      "Falha ao reiniciar disjuntor: Circuit breaker não encontrado: lusha",
    );
  });
});

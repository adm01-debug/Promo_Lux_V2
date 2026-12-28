// E171 (D00-68) — cenario J1-08 / achado G4-2.
//
// Ligar `lux-demo-mode` no console libera as telas protegidas sem conta. Isso e
// aceito (o modo existe para visitar a interface), mas so pode continuar
// aceitavel enquanto dois invariantes valerem:
//
//   1. o modo demonstracao nunca atravessa a guarda de uma rota de
//      administracao nem a de rota publica (login/signup);
//   2. a guarda de sessao continua existindo ANTES do atalho de demonstracao,
//      no mesmo componente — a ordem original era `isDemoMode` primeiro, e e
//      por isso que o visitante sem conta nao cai no /login.
//
// As mutacoes que este teste pega: remover a checagem de `isDemoMode` do
// AdminRoute, deixar o AdminRoute abrir para quem nao e admin, ou esvaziar o
// ProtectedRoute do guarda de sessao.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(resolve(__dirname, "../../App.tsx"), "utf8");

function componente(nome: string): string {
  const inicio = fonte.indexOf(`function ${nome}(`);
  expect(inicio, `${nome} sumiu do App.tsx`).toBeGreaterThan(0);
  const proximo = fonte.indexOf("\nfunction ", inicio + 1);
  return fonte.slice(inicio, proximo === -1 ? fonte.length : proximo);
}

describe("modo demonstracao nao contorna as guardas de rota (J1-08)", () => {
  it("ProtectedRoute mantem a checagem de sessao", () => {
    const bloco = componente("ProtectedRoute");
    expect(bloco).toContain("const { user, loading, mfaRequired");
    expect(bloco).toContain("if (!user)");
    expect(bloco).toContain('<Navigate to="/login"');
  });

  it("ProtectedRoute exige segundo fator antes de liberar", () => {
    const bloco = componente("ProtectedRoute");
    expect(bloco).toContain("if (mfaRequired)");
    expect(bloco).toContain("MfaEnrollmentGate");
  });

  it("AdminRoute continuaria fechando se nao fosse o modo demonstracao", () => {
    // O atalho de demo so pode vir depois da montagem do estado e antes de
    // qualquer `return` que libere por falta de papel.
    const bloco = componente("AdminRoute");
    expect(bloco).toContain("if (!isAdmin)");
    expect(bloco).toContain('<Navigate to="/"');
    const demo = bloco.indexOf("if (isDemoMode) return <>{children}</>;");
    const semAdmin = bloco.indexOf("if (!isAdmin)");
    expect(demo).toBeGreaterThan(0);
    expect(semAdmin).toBeGreaterThan(demo);
  });

  it("PublicRoute tira do login quem esta em demonstracao", () => {
    const bloco = componente("PublicRoute");
    expect(bloco).toContain("if (isDemoMode)");
    expect(bloco).toContain('<Navigate to="/"');
  });

  it("o estado de demonstracao so nasce de uma chave do navegador, nunca de sessao", () => {
    const contexto = readFileSync(resolve(__dirname, "../DemoContext.tsx"), "utf8");
    expect(contexto).toContain('localStorage.getItem(DEMO_KEY) === "true"');
    // Nenhuma chamada de rede: ligar a chave nao autentica ninguem.
    expect(contexto).not.toContain("supabase");
    expect(contexto).not.toContain("fetch(");
  });
});

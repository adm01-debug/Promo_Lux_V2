import { describe, it, expect } from "vitest";
import { espelhoAindaNaoExiste, ESPELHO_NAO_CRIADO_POSTGREST } from "../useEspelhoEntidades";
import { VIEW_MAP } from "@/lib/viewRegistry";
import { DEMO_UNSUPPORTED_VIEWS } from "@/lib/demoViews";
import { ALL_VIEWS } from "@/hooks/useNavigationHistory";

/**
 * A tela de fornecedores/transportadoras só funciona ponta a ponta se estiver
 * registrada em todos os pontos de navegação: view registry (render), tipo
 * `View` (navegação), lista de views válidas (deep link `?view=espelho`) e
 * demonstração (aviso em vez de tela vazia). Faltar um deles deixa a tela
 * inalcançável ou quebrando a navegação.
 */
describe("view espelho registrada em todos os pontos de navegação", () => {
  it("está no registry de views", () => {
    expect(Object.keys(VIEW_MAP)).toContain("espelho");
  });

  it("é reconhecida como view válida", () => {
    expect(ALL_VIEWS).toContain("espelho");
  });

  it("mostra o aviso da demonstração em vez de tela vazia", () => {
    expect(DEMO_UNSUPPORTED_VIEWS).toContain("espelho");
  });
});

/**
 * Enquanto a migration do espelho não é aplicada em produção, o PostgREST
 * responde PGRST205. Tratar isso como falha comum viraria "sem dados" enganoso;
 * a tela precisa distinguir para pedir a aplicação da migration.
 */
describe("espelhoAindaNaoExiste", () => {
  it("reconhece a tabela ausente no PostgREST", () => {
    expect(espelhoAindaNaoExiste({ code: ESPELHO_NAO_CRIADO_POSTGREST })).toBe(true);
  });

  it("não confunde erro comum de leitura com tabela ausente", () => {
    expect(espelhoAindaNaoExiste({ code: "42501" })).toBe(false);
    expect(espelhoAindaNaoExiste(null)).toBe(false);
  });
});
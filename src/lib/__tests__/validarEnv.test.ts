import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  variaveisAusentes,
  mensagemConfiguracaoAusente,
  validarEnvNaInicializacao,
  VARIAVEIS_OBRIGATORIAS,
} from "../validarEnv";

/**
 * Etapa 260: sem configuracao o app deve falhar com mensagem legivel em vez de
 * tela branca. Aqui provamos a deteccao e o que o usuario ve.
 */
const COMPLETO = {
  VITE_SUPABASE_URL: "https://x.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "chave",
  VITE_SUPABASE_PROJECT_ID: "x",
};

describe("variaveisAusentes", () => {
  it("nao acusa nada quando as tres estao preenchidas", () => {
    expect(variaveisAusentes(COMPLETO)).toEqual([]);
  });

  it("acusa cada uma das tres quando faltam", () => {
    expect(variaveisAusentes({})).toEqual([...VARIAVEIS_OBRIGATORIAS]);
  });

  it("trata string vazia e so espacos como ausente", () => {
    for (const nome of VARIAVEIS_OBRIGATORIAS) {
      expect(variaveisAusentes({ ...COMPLETO, [nome]: "" })).toEqual([nome]);
      expect(variaveisAusentes({ ...COMPLETO, [nome]: "   " })).toEqual([nome]);
    }
  });
});

describe("mensagemConfiguracaoAusente", () => {
  it("diz o que faltou e onde corrigir", () => {
    const texto = mensagemConfiguracaoAusente(["VITE_SUPABASE_URL"]);
    expect(texto).toContain("faltam variaveis de ambiente");
    expect(texto).toContain("VITE_SUPABASE_URL");
    expect(texto).toContain(".env");
  });
});

describe("validarEnvNaInicializacao", () => {
  let erro: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
    erro = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    erro.mockRestore();
    document.body.innerHTML = "";
  });

  it("nao mexe na tela quando a configuracao esta completa", () => {
    expect(validarEnvNaInicializacao(COMPLETO)).toEqual([]);
    expect(document.getElementById("root")?.innerHTML).toBe("");
    expect(erro).not.toHaveBeenCalled();
  });

  it("mostra o alerta na raiz quando falta configuracao", () => {
    const ausentes = validarEnvNaInicializacao({
      ...COMPLETO,
      VITE_SUPABASE_PROJECT_ID: undefined,
    });
    expect(ausentes).toEqual(["VITE_SUPABASE_PROJECT_ID"]);
    const alerta = document.querySelector('#root [role="alert"]');
    expect(alerta).toBeTruthy();
    expect(alerta?.textContent).toContain("VITE_SUPABASE_PROJECT_ID");
    expect(erro).toHaveBeenCalled();
  });
});

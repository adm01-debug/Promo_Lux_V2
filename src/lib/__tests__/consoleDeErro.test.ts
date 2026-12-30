// E197 (I07-11): o cliente nao ve mais detalhe tecnico no navegador. Em
// producao o erro vai para o coletor; em desenvolvimento continua no console.
import { afterEach, describe, expect, it, vi } from "vitest";

const enviar = vi.fn(async () => new Response("{}"));
vi.mock("@/lib/reportarErro", () => ({ reportarErro: vi.fn(() => true) }));

import { reportarErro } from "@/lib/reportarErro";
import { avisarNoConsole } from "../consoleDeErro";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(reportarErro).mockClear();
  vi.restoreAllMocks();
  void enviar;
});

describe("avisarNoConsole: erro tecnico nao chega ao cliente", () => {
  it("em desenvolvimento escreve no console e nao envia", () => {
    vi.stubEnv("DEV", true);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    avisarNoConsole("query", "[WorkflowsView] list falhou", new Error("RLS"));

    expect(warn).toHaveBeenCalledWith("[WorkflowsView] list falhou", expect.any(Error));
    expect(reportarErro).not.toHaveBeenCalled();
  });

  it("em producao nao escreve no console e envia so o motivo", () => {
    vi.stubEnv("DEV", false);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    avisarNoConsole("query", "[WorkflowsView] list falhou", new Error("permission denied for table companies"));

    expect(warn).not.toHaveBeenCalled();
    expect(reportarErro).toHaveBeenCalledWith("query", {
      message: "[WorkflowsView] list falhou permission denied for table companies",
    });
  });

  it("detalhe desconhecido nao vira texto solto", () => {
    vi.stubEnv("DEV", false);

    avisarNoConsole("react", "[graficos] ignorado", { tentativas: 3 });

    expect(reportarErro).toHaveBeenCalledWith("react", { message: "[graficos] ignorado" });
  });

  it("sem detalhe, o rotulo vai sozinho", () => {
    vi.stubEnv("DEV", false);

    avisarNoConsole("error", "[Configuracao] chave ausente");

    expect(reportarErro).toHaveBeenCalledWith("error", { message: "[Configuracao] chave ausente" });
  });
});
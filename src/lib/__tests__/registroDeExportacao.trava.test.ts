import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const rpc = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  getActiveOrgId: () => "org-1",
}));
vi.mock("@/lib/consoleDeErro", () => ({ avisarNoConsole: vi.fn() }));
const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({
  toast: (...a: unknown[]) => toast(...a),
}));

// Este arquivo testa o estado DESLIGADO (sem liberacao), entao limpa o
// curinga que o setup.ts define para os demais testes.
(
  import.meta.env as unknown as Record<string, string>
).VITE_TELAS_EXPORTACAO_LIBERADAS = "";
const { downloadCSV, sanitizeCell } = await import("@/lib/exportCSV");
const { gmapsApi } = await import("@/lib/api/gmaps");

const cliques: string[] = [];

beforeEach(() => {
  rpc.mockReset();
  toast.mockReset();
  cliques.length = 0;
  // jsdom não baixa arquivo: cada createObjectURL/clique é observado aqui.
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: (b: Blob) => {
      cliques.push(`blob:${b.size}`);
      return "blob:x";
    },
    revokeObjectURL: () => undefined,
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    cliques.push(`click:${this.download}`);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("downloadCSV com a exportação desligada (E090)", () => {
  it("não gera arquivo quando a tela não está liberada", async () => {
    downloadCSV([{ nome: "ACME" }], "empresas.csv");
    expect(cliques).toEqual([]);
    // avisarExportacaoDesligada carrega o toast por import dinâmico.
    for (let i = 0; i < 50 && toast.mock.calls.length === 0; i++) {
      await new Promise((r) => setTimeout(r, 10));
    }
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Exportação desligada",
        variant: "destructive",
      }),
    );
    expect(cliques).toEqual([]);
  });

  it("continua sanitizando a célula (proteção de fórmula intacta)", () => {
    expect(sanitizeCell("=cmd|calc")).toBe("'=cmd|calc");
    expect(sanitizeCell(-5)).toBe("-5");
  });
});

describe("exportação do Google Maps com a exportação desligada (E090)", () => {
  it.each(["csv", "json"] as const)(
    "recusa %s sem buscar o arquivo",
    async (formato) => {
      const buscar = vi.fn();
      vi.stubGlobal("fetch", buscar);
      await expect(gmapsApi.exportJob("job-1", formato)).rejects.toThrow(
        /desligada/,
      );
      expect(buscar).not.toHaveBeenCalled();
      expect(cliques).toEqual([]);
    },
  );
});

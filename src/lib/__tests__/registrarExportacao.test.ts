// E177: todo download passa pelo registro (tela e linhas, nunca conteúdo) e o
// registro que falha não derruba o download.
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
let empresa: string | null = "org-1";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...a),
    auth: {
      getSession: async () => ({ data: { session: { access_token: "t" } } }),
    },
  },
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  getActiveOrgId: () => empresa,
}));
// E197/E177: a falha do registro vai pelo auxiliar (console em desenvolvimento,
// error-report em producao), nunca por console.warn solto.
const avisar = vi.hoisted(() => vi.fn());
vi.mock("../reportarErroNoNavegador", () => ({
  reportarErroNoNavegador: (...args: unknown[]) => avisar(...args),
}));

import { gmapsApi } from "../api/gmaps";
import { downloadCSV } from "../exportCSV";
import { registrarExportacao } from "../registrarExportacao";

beforeEach(() => {
  empresa = "org-1";
  rpc.mockReset().mockResolvedValue({ data: null, error: null });
  globalThis.URL.createObjectURL = vi.fn().mockReturnValue("blob:teste");
  globalThis.URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});

describe("registro de exportação", () => {
  it("downloadCSV registra a tela e o número de linhas, sem o conteúdo", () => {
    downloadCSV(
      [{ Email: "a@b.com" }, { Email: "c@d.com" }],
      "empresas_2026-12-27.csv",
    );

    expect(rpc).toHaveBeenCalledWith("registrar_exportacao", {
      _org_id: "org-1",
      _tela: "empresas",
      _linhas: 2,
    });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain("a@b.com");
  });

  it.each([
    ["csv", 'name,location\nA,"Rua 1,\nsala 2"\nB,Centro'],
    ["json", JSON.stringify([{ name: "A" }, { name: "B" }])],
  ] as const)(
    "download do Google Maps em %s registra as linhas do arquivo",
    async (formato, corpo) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(corpo)));

      await gmapsApi.exportJob("job-1", formato);

      await vi.waitFor(() =>
        expect(rpc).toHaveBeenCalledWith("registrar_exportacao", {
          _org_id: "org-1",
          _tela: "resultados-do-google-maps",
          _linhas: 2,
        }),
      );
      vi.unstubAllGlobals();
    },
  );

  it("sem empresa ativa não chama o banco", () => {
    empresa = null;
    registrarExportacao("empresas.csv", 1);
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    [
      "erro do banco",
      () => rpc.mockResolvedValue({ error: { message: "negado" } }),
    ],
    ["rede fora", () => rpc.mockRejectedValue(new Error("offline"))],
  ])(
    "%s: o download acontece e a falha vira aviso",
    async (_caso, preparar) => {
      preparar();
      avisar.mockClear();

      expect(() => downloadCSV([{ a: 1 }], "x.csv")).not.toThrow();

      await vi.waitFor(() => expect(avisar).toHaveBeenCalled());
    },
  );
});

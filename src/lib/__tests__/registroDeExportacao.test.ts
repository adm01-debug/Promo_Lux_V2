import { describe, it, expect, vi, beforeEach } from "vitest";

const rpc = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

let orgAtiva: string | null = null;
vi.mock("@/integrations/supabase/withOrg", () => ({ getActiveOrgId: () => orgAtiva }));

const consoleFalhou = vi.fn();
vi.mock("@/lib/consoleDeErro", () => ({ avisarNoConsole: (...a: unknown[]) => consoleFalhou(...a) }));

const { registrarDownload } = await import("@/lib/registroDeExportacao");

beforeEach(() => {
  rpc.mockReset();
  consoleFalhou.mockReset();
  orgAtiva = "org-1";
});

describe("registrarDownload (E177)", () => {
  it("grava ator, empresa, tela e linhas na função de auditoria", async () => {
    rpc.mockResolvedValue({ error: null });
    await registrarDownload({ tela: "Monitoramento / Execuções", linhas: 42 });
    expect(rpc).toHaveBeenCalledWith("registrar_exportacao", {
      _org_id: "org-1",
      _tela: "Monitoramento / Execuções",
      _linhas: 42,
    });
  });

  it("não falha o download quando a auditoria devolve erro", async () => {
    rpc.mockResolvedValue({ error: { message: "sem acesso a esta empresa" } });
    await expect(registrarDownload({ tela: "x", linhas: 1 })).resolves.toBeUndefined();
    expect(consoleFalhou).toHaveBeenCalled();
  });

  it("não falha o download quando a chamada lança", async () => {
    rpc.mockRejectedValue(new Error("rede"));
    await expect(registrarDownload({ tela: "x", linhas: 1 })).resolves.toBeUndefined();
  });

  it("não chama o banco quando não há empresa ativa", async () => {
    orgAtiva = null;
    await registrarDownload({ tela: "x", linhas: 1 });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("deixa o parâmetro de linhas no padrão do banco quando é desconhecido ou inválido", async () => {
    rpc.mockResolvedValue({ error: null });
    await registrarDownload({ tela: "x" });
    expect(rpc.mock.calls[0][1]._linhas).toBeUndefined();
    await registrarDownload({ tela: "x", linhas: Number.NaN });
    expect(rpc.mock.calls[1][1]._linhas).toBeUndefined();
  });
});

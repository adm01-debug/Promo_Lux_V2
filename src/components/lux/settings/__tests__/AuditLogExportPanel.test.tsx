import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PiiRule } from "@/hooks/usePiiRules";

const regras = vi.hoisted(() => ({ valor: [] as unknown[] }));
const contagem = vi.hoisted(() => ({ fn: vi.fn(async () => 0) }));

vi.mock("@/hooks/useAuditLogExport", async () => {
  const actual = await vi.importActual<typeof import("@/hooks/useAuditLogExport")>(
    "@/hooks/useAuditLogExport",
  );
  return {
    ...actual,
    useAuditLogExport: () => ({
      actions: [],
      tables: [],
      facetsLoading: false,
      countLogs: contagem.fn,
      download: vi.fn(),
      isExporting: false,
    }),
  };
});

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("@/hooks/usePiiRules", async () => {
  const actual = await vi.importActual<typeof import("@/hooks/usePiiRules")>("@/hooks/usePiiRules");
  return { ...actual, usePiiRules: () => ({ data: regras.valor }) };
});

import { AuditLogExportPanel } from "../AuditLogExportPanel";

const LIGADA: PiiRule = { category: "email", action: "mask", enabled: true };

const renderizar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuditLogExportPanel />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  regras.valor = [];
  contagem.fn = vi.fn(async () => 0);
});

describe("AuditLogExportPanel — aviso de mascaramento", () => {
  it("avisa que o arquivo sai mascarado quando ha regra ligada", () => {
    regras.valor = [LIGADA];
    renderizar();
    expect(screen.getByText("O arquivo sai com dados sensíveis mascarados")).toBeTruthy();
    expect(screen.getByText(/1 regra\(s\) ativa\(s\)/)).toBeTruthy();
  });

  it("nao avisa nada quando nenhuma regra esta ligada", () => {
    regras.valor = [{ ...LIGADA, enabled: false }];
    renderizar();
    expect(screen.queryByText("O arquivo sai com dados sensíveis mascarados")).toBeNull();
  });
});

describe("AuditLogExportPanel — previa do volume", () => {
  it("mostra quantos registros o filtro atual devolve", async () => {
    contagem.fn = vi.fn(async () => 1234);
    renderizar();
    await waitFor(() =>
      expect(screen.getByText(/O filtro atual devolve 1\.234 registro\(s\)/)).toBeTruthy(),
    );
    expect(contagem.fn).toHaveBeenCalledWith({
      from: null,
      to: null,
      action: null,
      tableName: null,
    });
  });

  it("avisa quando o filtro passa do teto de 200.000 registros do export", async () => {
    contagem.fn = vi.fn(async () => 250_000);
    renderizar();
    await waitFor(() =>
      expect(screen.getByText("O filtro atual passa do teto do export")).toBeTruthy(),
    );
    expect(screen.getByText(/São 250\.000 registros e o export para em 200\.000/)).toBeTruthy();
  });

  it("nao avisa do teto quando a contagem cabe no limite", async () => {
    contagem.fn = vi.fn(async () => 199_999);
    renderizar();
    await waitFor(() =>
      expect(screen.getByText(/O filtro atual devolve 199\.999 registro\(s\)/)).toBeTruthy(),
    );
    expect(screen.queryByText("O filtro atual passa do teto do export")).toBeNull();
  });
});

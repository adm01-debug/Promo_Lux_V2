import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";

/**
 * E010: as telas que dependem das rotinas de plataforma não montam (nem chamam
 * o banco) para quem é só admin da organização.
 */
const estado = vi.hoisted(() => ({
  plataforma: false,
  falha: null as { message: string } | null,
  acessos: [] as string[],
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder = new Proxy({} as Record<string, unknown>, {
    get(_t, prop) {
      if (prop === "then")
        return (res: (v: unknown) => void) => res({ data: [], error: null });
      return () => builder;
    },
  });
  return {
    supabase: {
      from: (tabela: string) => {
        estado.acessos.push(tabela);
        return builder;
      },
      rpc: (nome: string) => {
        estado.acessos.push(nome);
        if (nome === "has_role")
          return Promise.resolve({
            data: estado.plataforma,
            error: estado.falha,
          });
        return Promise.resolve({ data: [], error: null });
      },
    },
  };
});

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));

// Admin da organização em todos os casos: não é isso que libera estas telas.
vi.mock("@/hooks/usePermissions", () => ({ useCan: () => true }));

import { RotinasHttpPanel } from "../../monitoring/RotinasHttpPanel";
import { PartitionAdvisoryPanel } from "../../monitoring/PartitionAdvisoryPanel";
import { RLSDiscoveryView } from "../../settings/RLSDiscoveryView";
import { RLSRegistryCoverage } from "../../settings/RLSRegistryCoverage";

function montar(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

const RECUSA = "Só para o administrador da plataforma";

describe.each([
  ["RotinasHttpPanel", <RotinasHttpPanel />, "cron_http_resumo"],
  [
    "PartitionAdvisoryPanel",
    <PartitionAdvisoryPanel />,
    "partition_advisories",
  ],
  ["RLSDiscoveryView", <RLSDiscoveryView />, "pg_catalog_rls_tables"],
  ["RLSRegistryCoverage", <RLSRegistryCoverage />, "pg_catalog_rls_tables"],
])("%s", (_nome, tela, leitura) => {
  beforeEach(() => {
    estado.plataforma = false;
    estado.falha = null;
    estado.acessos.length = 0;
  });

  it("admin só da organização vê a recusa e nada é consultado", async () => {
    montar(tela);
    expect(await screen.findByText(RECUSA)).toBeInTheDocument();
    expect(estado.acessos).toEqual(["has_role"]);
  });

  it("admin da plataforma vê a tela", async () => {
    estado.plataforma = true;
    montar(tela);
    await waitFor(() => expect(estado.acessos).toContain(leitura));
    expect(screen.queryByText(RECUSA)).not.toBeInTheDocument();
  });

  it("falha ao conferir a permissão aparece como erro, sem consultar", async () => {
    estado.falha = { message: "sem rede" };
    montar(tela);
    expect(await screen.findByRole("alert")).toHaveTextContent("sem rede");
    expect(estado.acessos).toEqual(["has_role"]);
  });
});

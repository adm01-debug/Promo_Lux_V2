import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminCompaniesView from "../AdminCompanies";

const invoke = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

const demo = { isDemoMode: false };
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: demo.isDemoMode, exitDemo: vi.fn() }),
}));

function renderizar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={cliente}>
      <AdminCompaniesView />
    </QueryClientProvider>,
  );
}

describe("AdminCompaniesView — modo demonstração", () => {
  beforeEach(() => {
    invoke.mockReset();
    invoke.mockResolvedValue({ data: { total: 0, count: 0, companies: [] }, error: null });
    demo.isDemoMode = false;
  });

  it("não chama admin-list-companies sem sessão e explica a ausência de dados", () => {
    demo.isDemoMode = true;
    renderizar();

    expect(invoke).not.toHaveBeenCalled();
    expect(screen.getByText(/esta visão usa os dados da sua conta/i)).toBeTruthy();
    expect(screen.queryByText(/nenhuma company encontrada/i)).toBeNull();
  });

  it("fora da demonstração consulta a function e renderiza a contagem", async () => {
    invoke.mockResolvedValue({
      data: { total: 3, count: 3, companies: [] },
      error: null,
    });
    renderizar();

    expect(await screen.findByText(/no total/)).toBeTruthy();
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(String(invoke.mock.calls[0][0])).toContain("admin-list-companies");
  });
});

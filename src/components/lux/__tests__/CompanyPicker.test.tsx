import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

// O cmdk consulta ResizeObserver, que o jsdom nao implementa.
if (!("ResizeObserver" in globalThis)) {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const EMPRESAS = [
  { id: "11111111-1111-1111-1111-111111111111", name: "Acme Ltda" },
  { id: "22222222-2222-2222-2222-222222222222", name: "Beta Serviços" },
];

const selectMock = vi.fn(() => ({
  order: () => ({ limit: () => Promise.resolve({ data: EMPRESAS, error: null }) }),
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => ({ select: selectMock }) },
}));
vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: false }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-teste" }),
}));

const { CompanyPicker } = await import("../CompanyPicker");

const envolver = (filho: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{filho}</QueryClientProvider>;
};

describe("CompanyPicker (gap F9)", () => {
  beforeEach(() => selectMock.mockClear());

  it("grava o company_id da empresa escolhida, não só o nome", async () => {
    const onEscolher = vi.fn();
    render(envolver(<CompanyPicker empresaId={null} empresaNome="" onEscolher={onEscolher} />));

    fireEvent.click(screen.getByRole("combobox"));
    const item = await screen.findByText("Acme Ltda");
    fireEvent.click(item);

    await waitFor(() => expect(onEscolher).toHaveBeenCalledWith({ id: EMPRESAS[0].id, nome: "Acme Ltda" }));
  });

  it("mostra a empresa vinculada no gatilho", async () => {
    render(envolver(
      <CompanyPicker empresaId={EMPRESAS[1].id} empresaNome="Beta Serviços" onEscolher={vi.fn()} />,
    ));
    expect(screen.getByRole("combobox")).toHaveTextContent("Beta Serviços");
    expect(screen.getByRole("combobox").getAttribute("aria-label")).toContain("vinculada ao CRM");
  });

  it("com permitirTexto oferece nome livre (company_id nulo) para empresa fora do CRM", async () => {
    const onEscolher = vi.fn();
    render(envolver(<CompanyPicker empresaId={null} empresaNome="" onEscolher={onEscolher} permitirTexto />));

    fireEvent.click(screen.getByRole("combobox"));
    const campo = await screen.findByPlaceholderText("Buscar empresa do CRM...");
    fireEvent.change(campo, { target: { value: "Empresa Nova" } });

    const livre = await screen.findByText('Usar "Empresa Nova" como nome');
    fireEvent.click(livre);

    await waitFor(() => expect(onEscolher).toHaveBeenCalledWith({ id: null, nome: "Empresa Nova" }));
  });
});
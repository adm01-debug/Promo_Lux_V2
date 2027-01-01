import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));
vi.mock("@/hooks/unsaved-changes-context", () => ({
  useUnsavedChanges: () => ({
    setHasUnsavedChanges: vi.fn(),
    confirmNavigation: (cb: () => void) => cb(),
    hasUnsavedChanges: false,
  }),
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => ({}) },
  getActiveOrgId: () => "org-1",
  OrgMismatchError: class OrgMismatchError extends Error {},
}));
vi.mock("@/components/lux/map/MapMarkerIcons", () => ({
  geocodeLocation: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/hooks/useCnpjEnrich", () => ({
  useCnpjEnrich: () => ({ status: "idle", enrich: vi.fn(), reset: vi.fn() }),
}));
vi.mock("@/hooks/useCnpjAutoEnrichSetting", () => ({
  useCnpjAutoEnrichSetting: () => ({ enabled: false }),
}));

import { AddCompanyDialog } from "@/components/lux/AddCompanyDialog";
import { EditCompanyDialog } from "@/components/lux/EditCompanyDialog";

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  );
}

describe("Modais de empresa — rodapé com Cancelar", () => {
  it("Nova empresa: Cancelar fecha o modal e descarta o que foi digitado", () => {
    render(<AddCompanyDialog />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole("button", { name: "Nova Empresa" }));
    fireEvent.change(screen.getByPlaceholderText("Nome da empresa"), {
      target: { value: "Acme" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Nova Empresa" }));
    expect(screen.getByPlaceholderText("Nome da empresa")).toHaveValue("");
  });

  it("Editar empresa: Cancelar pede o fechamento do modal", () => {
    const onOpenChange = vi.fn();
    const empresa = {
      id: "emp-1",
      name: "Acme",
      sector: "Indústria",
      location: "São Paulo",
      employees: "50",
      revenue: "1000000",
    };
    render(
      <EditCompanyDialog company={empresa} open onOpenChange={onOpenChange} />,
      { wrapper: Wrapper },
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

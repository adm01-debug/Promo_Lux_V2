import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }),
    }),
    rpc: vi.fn(),
  },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { ScimPanel } from "../ScimPanel";

const renderizar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ScimPanel />
    </QueryClientProvider>,
  );
};

describe("ScimPanel — grupos de papel", () => {
  it("mostra os grupos que o IdP deve mapear para cada papel", () => {
    renderizar();
    expect(screen.getByText("Grupos → papéis")).toBeTruthy();
    for (const id of ["lux-admin", "lux-sdr", "lux-viewer"]) {
      expect(screen.getByText(id)).toBeTruthy();
    }
  });

  it("declara o endpoint de Groups junto dos demais", () => {
    renderizar();
    expect(screen.getByText(/Users \(CRUD\), Groups \(mapeamento para papéis\)/)).toBeTruthy();
  });
});
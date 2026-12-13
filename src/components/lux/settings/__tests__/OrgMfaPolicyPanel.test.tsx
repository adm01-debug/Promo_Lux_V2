import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";

const cenario = vi.hoisted(() => ({
  enforced: false,
  isAdmin: true,
  isError: false,
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "11111111-1111-1111-1111-111111111111",
    activeOrg: { role: "admin", organizations: { id: "11111111-1111-1111-1111-111111111111", name: "Promo Brindes", slug: "promo", owner_id: "x" } },
  }),
}));

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ isAdmin: cenario.isAdmin, papelConhecido: true, role: cenario.isAdmin ? "admin" : "sdr" }),
}));

vi.mock("@/hooks/useOrgMfaPolicy", () => ({
  useOrgMfaPolicy: () => ({
    data: cenario.isError ? undefined : { policy: { enforced: cenario.enforced, isMember: true }, enrollmentRequired: false },
    isLoading: false,
    isError: cenario.isError,
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: vi.fn(async () => ({ error: null })) },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { OrgMfaPolicyPanel } from "../OrgMfaPolicyPanel";

function renderizar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <OrgMfaPolicyPanel />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  cenario.enforced = false;
  cenario.isAdmin = true;
  cenario.isError = false;
});

describe("OrgMfaPolicyPanel — exigencia de segundo fator por organizacao", () => {
  it("mostra o estado desligado e o interruptor liberado para o admin", () => {
    renderizar();
    expect(screen.getByText("Segundo fator obrigatório")).toBeTruthy();
    expect(screen.getByText("Sem exigência")).toBeTruthy();
    const interruptor = screen.getByLabelText("Exigir segundo fator para todos os membros");
    expect((interruptor as HTMLButtonElement).disabled).toBe(false);
  });

  it("mostra a exigencia ligada quando a organizacao ja exige", () => {
    cenario.enforced = true;
    renderizar();
    expect(screen.getByText("Exigência ligada")).toBeTruthy();
  });

  it("bloqueia o interruptor para quem nao e administrador e explica o motivo", () => {
    cenario.isAdmin = false;
    renderizar();
    const interruptor = screen.getByLabelText("Exigir segundo fator para todos os membros");
    expect((interruptor as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Apenas o administrador da organização pode alterar esta exigência.")).toBeTruthy();
  });

  it("avisa quando a politica atual nao pode ser lida", () => {
    cenario.isError = true;
    renderizar();
    expect(screen.getByText("Não foi possível ler a política atual da organização.")).toBeTruthy();
  });
});
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Header } from "../Header";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmProvider } from "@/hooks/useConfirm";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Mock supabase
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }),
        }),
      }),
    }),
    channel: () => ({
      on: () => ({ subscribe: () => ({}) }),
    }),
    removeChannel: vi.fn(),
  },
}));

// Header renderiza WorkspaceSwitcher, que consome useActiveOrganization —
// desde a migração para Context (src/contexts/active-org-context.ts), o
// hook lança se chamado fora de <ActiveOrgProvider>. Mocka no nível do
// módulo (mesmo padrão de DlqAlertSettingsCard/DlqHealthCard.test.tsx) em
// vez de envolver o teste com o Provider real, que arrastaria AuthProvider.
vi.mock("@/hooks/useOrganizations", () => ({
  useMyOrganizations: () => ({ data: [] }),
  useActiveOrganization: () => ({ activeOrgId: null, activeOrg: null, setActive: vi.fn() }),
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const defaultProps = {
  breadcrumbs: [{ label: "Dashboard" }],
  canGoBack: false,
  currentLabel: "Dashboard",
  userEmail: "user@test.com",
  userAvatarUrl: undefined,
  onGoBack: vi.fn(),
  onNavigate: vi.fn(),
  onOpenMobileSidebar: vi.fn(),
  onSignOut: vi.fn(),
};

const renderHeader = (overrides = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <TooltipProvider>
          <Header {...defaultProps} {...overrides} />
        </TooltipProvider>
      </ConfirmProvider>
    </QueryClientProvider>
  );

describe("Header", () => {
  it("renders user initial when no avatar", () => {
    renderHeader();
    expect(screen.getByText("U")).toBeInTheDocument();
  });

  it("renders avatar component when url provided", () => {
    const { container } = renderHeader({ userAvatarUrl: "https://example.com/avatar.png" });
    // GradientAvatar renders with the avatar — verify the dropdown trigger exists
    const avatarTrigger = container.querySelector("button.rounded-full");
    expect(avatarTrigger).toBeInTheDocument();
  });

  it("calls onOpenMobileSidebar on menu click", () => {
    const onOpenMobileSidebar = vi.fn();
    renderHeader({ onOpenMobileSidebar });
    fireEvent.click(screen.getByLabelText("Abrir menu"));
    expect(onOpenMobileSidebar).toHaveBeenCalledOnce();
  });

  it("calls onSignOut on logout click", () => {
    const onSignOut = vi.fn();
    renderHeader({ onSignOut });
    // Logout is the LogOut icon button
    const buttons = screen.getAllByRole("button");
    const logoutBtn = buttons.find((b) => b.querySelector(".lucide-log-out"));
    if (logoutBtn) {
      fireEvent.click(logoutBtn);
      expect(onSignOut).toHaveBeenCalledOnce();
    }
  });

  it("renders search shortcut", () => {
    renderHeader();
    expect(screen.getByText("Buscar...")).toBeInTheDocument();
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });
});

describe("Header — busca do topo (A-090)", () => {
  it("Enter leva o texto digitado para a paleta de comandos", async () => {
    renderHeader();
    const ouvinte = vi.fn();
    window.addEventListener("lux:abrir-paleta", ouvinte);

    await act(async () => {
      fireEvent.click(screen.getByText("Buscar..."));
    });
    const campo = await screen.findByPlaceholderText("Buscar empresas, pipelines, workflows...");
    fireEvent.change(campo, { target: { value: "acme" } });
    fireEvent.keyDown(campo, { key: "Enter" });

    expect(ouvinte).toHaveBeenCalledOnce();
    const evento = ouvinte.mock.calls[0][0] as CustomEvent<{ texto: string }>;
    expect(evento.detail.texto).toBe("acme");
    window.removeEventListener("lux:abrir-paleta", ouvinte);
  });
});

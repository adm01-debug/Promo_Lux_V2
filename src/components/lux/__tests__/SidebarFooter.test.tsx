import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";

const saudeMock = vi.hoisted(() => ({
  atual: null as null | {
    status: string;
    last_check: string;
    idade_minutos: number;
    checks_atrasados: string[];
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => Promise.resolve({ count: 2, error: null }),
      }),
    }),
    rpc: () =>
      Promise.resolve({
        data: saudeMock.atual ? [saudeMock.atual] : [],
        error: null,
      }),
  },
}));

vi.mock("@/lib/viewRegistry", () => ({
  prefetchView: vi.fn(),
}));

// O rodapé também renderiza a lista completa do menu; os itens `adminOnly`
// (Empresas (Admin) e Monitoramento) só aparecem para administrador.
vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({
    role: "admin",
    isOwner: false,
    isAdmin: true,
    isSDR: false,
    isViewer: false,
    can: () => true,
  }),
  useCan: () => true,
}));

import { Sidebar } from "../layout/Sidebar";
import { NAV_ITEMS } from "../layout/nav-items";

// QueryClient novo por render: o cache compartilhado fazia o segundo teste ler o
// resultado do primeiro e nunca ver o estado novo.
const novoQc = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const defaultProps = {
  activeView: "dashboard" as const,
  collapsed: false,
  mobileOpen: false,
  onNavigate: vi.fn(),
  onMobileClose: vi.fn(),
  onToggleCollapse: vi.fn(),
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={novoQc()}>
    <TooltipProvider>{children}</TooltipProvider>
  </QueryClientProvider>
);

describe("Sidebar — P1 Dynamic Footer", () => {
  it("renders all nav items when expanded", () => {
    render(<Sidebar {...defaultProps} />, { wrapper });
    NAV_ITEMS.forEach((item) => {
      // Use getAllByText for items that might appear multiple times (nav item + footer title)
      const elements = screen.getAllByText(item.label);
      expect(elements.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders system status section when expanded", () => {
    render(<Sidebar {...defaultProps} />, { wrapper });
    const statusLabels = screen.getAllByText("Status do Sistema");
    expect(statusLabels.length).toBeGreaterThanOrEqual(1);
  });

  it("hides system status when collapsed", () => {
    render(<Sidebar {...defaultProps} collapsed />, { wrapper });
    expect(screen.queryByText("Status do Sistema")).not.toBeInTheDocument();
  });

  it("renders collapse button with correct text", () => {
    render(<Sidebar {...defaultProps} />, { wrapper });
    expect(screen.getByText("Recolher")).toBeInTheDocument();
  });

  it("hides nav labels when collapsed", () => {
    render(<Sidebar {...defaultProps} collapsed />, { wrapper });
    NAV_ITEMS.forEach((item) => {
      expect(screen.queryByText(item.label)).not.toBeInTheDocument();
    });
  });

  it("renders section headers when expanded", () => {
    render(<Sidebar {...defaultProps} />, { wrapper });
    expect(screen.getByText("Principal")).toBeInTheDocument();
    expect(screen.getByText("Prospecção")).toBeInTheDocument();
    expect(screen.getByText("Automação")).toBeInTheDocument();
    expect(screen.getByText("Sistema")).toBeInTheDocument();
  });

  it("highlights active view", () => {
    render(<Sidebar {...defaultProps} activeView="companies" />, { wrapper });
    const btn = screen.getByText("Empresas").closest("button");
    expect(btn?.className).toContain("text-primary");
  });

  it("renders status indicator dot", () => {
    const { container } = render(<Sidebar {...defaultProps} />, { wrapper });
    const dot = container.querySelector(".h-2.w-2.rounded-full.animate-pulse");
    expect(dot).toBeInTheDocument();
  });

  it("renders LUX branding text", () => {
    render(<Sidebar {...defaultProps} />, { wrapper });
    expect(screen.getByText("LUX", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("IA")).toBeInTheDocument();
  });

  it("renders Sparkles icon in branding", () => {
    const { container } = render(<Sidebar {...defaultProps} />, { wrapper });
    const sparkles = container.querySelector(".lucide-sparkles");
    expect(sparkles).toBeInTheDocument();
  });
});

// O rodapé dizia "Online" só por existir workflow ativo. Estes casos garantem que ele
// passa a refletir o retrato real da edge `health`.
describe("Sidebar — status reflete a sonda de saude", () => {
  const base = {
    last_check: new Date().toISOString(),
    idade_minutos: 3,
    checks_atrasados: [] as string[],
  };

  it("mostra online quando o retrato e recente e tudo saudavel", async () => {
    saudeMock.atual = { ...base, status: "healthy" };
    render(<Sidebar {...defaultProps} />, { wrapper });
    // O texto e montado por template literal, entao o matcher por string falha.
    // A contagem vem do mock de `workflows`; aqui interessa que a sonda recente e saudavel
    // deixe o rodape dizer Online.
    expect(
      await screen.findByText(
        (_, el) =>
          el?.tagName === "SPAN" && !!el?.textContent?.startsWith("Online —"),
      ),
    ).toBeInTheDocument();
  });

  it("denuncia a checagem degradada em vez de dizer online", async () => {
    saudeMock.atual = {
      ...base,
      status: "degraded",
      checks_atrasados: ["gmaps_api"],
    };
    render(<Sidebar {...defaultProps} />, { wrapper });
    expect(
      await screen.findByText(/Degradado — gmaps_api/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText((_, el) => !!el?.textContent?.startsWith("Online —")),
    ).not.toBeInTheDocument();
  });

  it("avisa quando a sonda parou de rodar", async () => {
    saudeMock.atual = { ...base, status: "healthy", idade_minutos: 20_129 };
    render(<Sidebar {...defaultProps} />, { wrapper });
    expect(await screen.findByText(/Sonda parada ha 335h/)).toBeInTheDocument();
  });

  it("nao finge saude quando nunca houve retrato", async () => {
    saudeMock.atual = null;
    render(<Sidebar {...defaultProps} />, { wrapper });
    expect(await screen.findByText("Sem retrato de saude")).toBeInTheDocument();
    expect(
      screen.queryByText((_, el) => !!el?.textContent?.startsWith("Online —")),
    ).not.toBeInTheDocument();
  });
});

import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock dependencies before imports
vi.mock("@/hooks/useDashboardData", () => ({
  useDashboardStats: vi.fn(),
}));

// A-088: a série dos mini-gráficos vem do banco; aqui ela é injetada.
vi.mock("@/hooks/useDashboardSparklines", () => ({
  useDashboardSparklines: vi.fn(),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

import { StatsGrid } from "../StatsGrid";
import { useDashboardStats } from "@/hooks/useDashboardData";
import { useDashboardSparklines } from "@/hooks/useDashboardSparklines";
import { TooltipProvider } from "@/components/ui/tooltip";

const mockStats = {
  activeWorkflows: 3,
  runningWorkflows: 1,
  totalCompanies: 150,
  enrichedCompanies: 75,
  todayScrapeJobs: 5,
  totalScrapeJobs: 10,
  completedScrapeJobs: 7,
  dealsValue: 250000,
  totalDeals: 12,
  conversionRate: 18,
  totalApiKeys: 3,
  totalWebhooks: 2
};

const wrapper = ({ children }: { children: ReactNode }) => <TooltipProvider>{children}</TooltipProvider>;

describe("StatsGrid — P1 Visual Differentiation", () => {
  beforeEach(() => {
    vi.mocked(useDashboardStats).mockReturnValue({
      data: mockStats,
      isLoading: false,
    } as ReturnType<typeof useDashboardStats>);
    vi.mocked(useDashboardSparklines).mockReturnValue({
      series: {
        dias: ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"],
        companies: [100, 110, 120, 130, 140, 145, 150],
        integrations: [1, 1, 2, 3, 4, 5, 5],
      },
      isLoading: false,
      isError: false,
    });
  });

  it("renders all 5 KPI cards", () => {
    render(<StatsGrid />, { wrapper });
    expect(screen.getByText("Workflows Ativos")).toBeInTheDocument();
    expect(screen.getByText("Total de Empresas")).toBeInTheDocument();
    expect(screen.getByText("Receita em Pipeline")).toBeInTheDocument();
    expect(screen.getByText("Taxa de Conversão")).toBeInTheDocument();
    expect(screen.getByText("Integrações")).toBeInTheDocument();
  });

  it("shows loading skeletons when data is loading", () => {
    vi.mocked(useDashboardStats).mockReturnValue({ data: undefined, isLoading: true } as ReturnType<typeof useDashboardStats>);
    const { container } = render(<StatsGrid />, { wrapper });
    // Should render 5 skeleton cards (based on current implementation)
    const skeletons = container.querySelectorAll(".glass");
    expect(skeletons.length).toBeGreaterThanOrEqual(4);
  });

  it("displays unique color themes per card via CARD_STYLES", () => {
    const { container } = render(<StatsGrid />, { wrapper });
    const cards = container.querySelectorAll(".glass.rounded-xl.p-5");
    expect(cards.length).toBeGreaterThanOrEqual(4);
    
    // Each card should have unique border styling
    const classNames = Array.from(cards).map(c => c.className);
    // Workflows = violet, Empresas = primary, Pipeline = emerald, Conversão = sky
    expect(classNames.some(c => c.includes("border-violet"))).toBe(true);
    expect(classNames.some(c => c.includes("border-primary"))).toBe(true);
    expect(classNames.some(c => c.includes("border-emerald"))).toBe(true);
    expect(classNames.some(c => c.includes("border-sky"))).toBe(true);
  });

  it("renders unique icon backgrounds per card", () => {
    const { container } = render(<StatsGrid />, { wrapper });
    const iconContainers = container.querySelectorAll(".h-9.w-9.rounded-lg");
    expect(iconContainers.length).toBeGreaterThanOrEqual(4);
    
    const classes = Array.from(iconContainers).map(el => el.className);
    expect(classes.some(c => c.includes("bg-violet"))).toBe(true);
    expect(classes.some(c => c.includes("bg-primary"))).toBe(true);
    expect(classes.some(c => c.includes("bg-emerald"))).toBe(true);
    expect(classes.some(c => c.includes("bg-sky"))).toBe(true);
  });

  it("shows progress bar for the conversion card", () => {
    const { container } = render(<StatsGrid />, { wrapper });
    const progressBars = container.querySelectorAll(".h-1\\.5.rounded-full");
    expect(progressBars.length).toBeGreaterThanOrEqual(1);
  });

  it("A-088: nao ha mais barra de progresso inventada na Receita em Pipeline", () => {
    // Era `progress: 65` ("conceptual progress toward goal"): um número fixo
    // apresentado como avanço em direção a uma meta que ninguém definiu.
    const { container } = render(<StatsGrid />, { wrapper });
    expect(container.querySelectorAll(".bg-emerald-500").length).toBe(0);
  });

  it("shows scrape progress bar with sky color", () => {
    const { container } = render(<StatsGrid />, { wrapper });
    const skyBars = container.querySelectorAll(".bg-sky-500");
    expect(skyBars.length).toBeGreaterThanOrEqual(1);
  });

  it("marks 'Total de Empresas' as featured (larger text)", () => {
    const { container } = render(<StatsGrid />, { wrapper });
    const featured = container.querySelector(".text-4xl");
    expect(featured).toBeInTheDocument();
  });

  it("computes match rate correctly", () => {
    render(<StatsGrid />, { wrapper });
    // 75/150 = 50%
    expect(screen.getByText("50% enr.")).toBeInTheDocument();
  });

  it("navigates to workflows on Workflows card click", () => {
    const onNavigate = vi.fn();
    render(<StatsGrid onNavigate={onNavigate} />, { wrapper });
    (screen.getByText("Workflows Ativos").closest("[class*=glass]") as HTMLElement)?.click();
  });

  it("usa trendUp para colorir a tendencia do KPI", () => {
    vi.mocked(useDashboardStats).mockReturnValue({
      data: { ...mockStats, conversionRate: 5 },
      isLoading: false,
    } as ReturnType<typeof useDashboardStats>);
    const { container } = render(<StatsGrid />, { wrapper });
    // conversionRate 5 => trendUp false => tendencia em vermelho
    expect(container.querySelector(".text-destructive")).not.toBeNull();
  });

  it("renders in 5-column grid on large screens", () => {
    const { container } = render(<StatsGrid />, { wrapper });
    const grid = container.querySelector(".grid");
    expect(grid?.className).toContain("lg:grid-cols-5");
  });

  it("A-088: desenha a serie real e nao uma onda calculada do numero atual", () => {
    render(<StatsGrid />, { wrapper });
    const graficos = screen.queryAllByTestId("sparkline");
    // Duas séries reais (empresas e integrações) e nenhuma a mais.
    expect(graficos.length).toBe(2);
  });

  it("A-088: sem serie do banco, nenhum cartao ganha grafico", () => {
    vi.mocked(useDashboardSparklines).mockReturnValue({
      series: null,
      isLoading: false,
      isError: true,
    });
    render(<StatsGrid />, { wrapper });
    expect(screen.queryAllByTestId("sparkline")).toHaveLength(0);
    // Os números continuam na tela: o que some é só a linha de tendência.
    expect(screen.getByText("Total de Empresas")).toBeInTheDocument();
  });

  it("A-088: serie curta demais nao vira grafico", () => {
    vi.mocked(useDashboardSparklines).mockReturnValue({
      series: { dias: ["2026-12-15", "2026-12-16"], companies: [1, 2], integrations: [0, 1] },
      isLoading: false,
      isError: false,
    });
    render(<StatsGrid />, { wrapper });
    expect(screen.queryAllByTestId("sparkline")).toHaveLength(0);
  });

  it("A-088: conversao zero nao e 'Em crescimento'", () => {
    vi.mocked(useDashboardStats).mockReturnValue({
      data: { ...mockStats, conversionRate: 0 },
      isLoading: false,
    } as ReturnType<typeof useDashboardStats>);
    render(<StatsGrid />, { wrapper });
    expect(screen.getByText("Sem conversão")).toBeInTheDocument();
    expect(screen.queryByText("Em crescimento")).not.toBeInTheDocument();
  });
  it("E045: conversao entre 0 e 15% nao afirma crescimento", () => {
    vi.mocked(useDashboardStats).mockReturnValue({
      data: { ...mockStats, conversionRate: 8 },
      isLoading: false,
    } as ReturnType<typeof useDashboardStats>);
    render(<StatsGrid />, { wrapper });
    expect(screen.getByText("Abaixo de 15%")).toBeInTheDocument();
    expect(screen.queryByText("Em crescimento")).not.toBeInTheDocument();
  });

  it("E045: sem chave nem webhook, o cartao nao diz API Ativa", () => {
    vi.mocked(useDashboardStats).mockReturnValue({
      data: { ...mockStats, totalApiKeys: 0, totalWebhooks: 0 },
      isLoading: false,
    } as ReturnType<typeof useDashboardStats>);
    render(<StatsGrid />, { wrapper });
    expect(screen.getByText("Nenhuma integração")).toBeInTheDocument();
    expect(screen.queryByText("API Ativa")).not.toBeInTheDocument();
  });

  it("E045: workflows em execucao nao aparecem como crescimento", () => {
    vi.mocked(useDashboardStats).mockReturnValue({
      data: { ...mockStats, activeWorkflows: 3, runningWorkflows: 2 },
      isLoading: false,
    } as ReturnType<typeof useDashboardStats>);
    render(<StatsGrid />, { wrapper });
    expect(screen.getByText("1 sem execução")).toBeInTheDocument();
    expect(screen.queryByText("+2")).not.toBeInTheDocument();
  });
});

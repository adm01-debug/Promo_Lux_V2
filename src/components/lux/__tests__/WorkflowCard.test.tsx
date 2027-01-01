import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { mockFramerMotion } from "@/test/mockFramerMotion";

vi.mock("framer-motion", () => mockFramerMotion());

import { WorkflowCard } from "../workflows/WorkflowCard";
import type { Workflow } from "@/lib/api/workflows";

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const renderCard = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);

const mockWorkflow: Workflow = {
  id: "wf-1",
  name: "Prospecção SP",
  description: "Pipeline automático São Paulo",
  status: "active",
  steps: [
    { id: "s1", type: "scrape", label: "Google Maps", provider: "gmaps" },
    { id: "s2", type: "enrich", label: "Enriquecer", provider: "Waterfall" },
  ],
  leads_processed: 500,
  leads_qualified: 120,
  success_rate: 70,
  last_run_at: "2026-04-01T12:00:00Z",
  config: {},
  created_at: "",
  updated_at: "",
  workflow_runs: [],
};

describe("WorkflowCard", () => {
  const defaultProps = {
    workflow: mockWorkflow,
    index: 0,
    isExpanded: false,
    isRunning: false,
    onToggleExpand: vi.fn(),
    onRun: vi.fn(),
    onToggleStatus: vi.fn(),
    onDelete: vi.fn(),
  };

  it("renders workflow name and description", () => {
    renderCard(<WorkflowCard {...defaultProps} />);
    expect(screen.getByText("Prospecção SP")).toBeInTheDocument();
    expect(screen.getByText("Pipeline automático São Paulo")).toBeInTheDocument();
  });

  it("renders status badge", () => {
    renderCard(<WorkflowCard {...defaultProps} />);
    expect(screen.getByText("Ativo")).toBeInTheDocument();
  });

  it("calls onToggleExpand when clicked", () => {
    const onToggleExpand = vi.fn();
    renderCard(<WorkflowCard {...defaultProps} onToggleExpand={onToggleExpand} />);
    fireEvent.click(screen.getByText("Prospecção SP"));
    expect(onToggleExpand).toHaveBeenCalled();
  });

  it("shows expanded content with stats when expanded", () => {
    renderCard(<WorkflowCard {...defaultProps} isExpanded={true} />);
    expect(screen.getByText("500")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("70%")).toBeInTheDocument();
  });

  it("shows running state on button", () => {
    renderCard(<WorkflowCard {...defaultProps} isExpanded={true} isRunning={true} />);
    expect(screen.getByText("Executando...")).toBeInTheDocument();
  });

  it("mostra a agenda padrao quando o config nao tem schedule_minutes", () => {
    renderCard(<WorkflowCard {...defaultProps} isExpanded={true} />);
    expect(screen.getByText("Padrão (a cada 6 h)")).toBeInTheDocument();
  });

  it("mostra a periodicidade configurada", () => {
    renderCard(
      <WorkflowCard
        {...defaultProps}
        workflow={{ ...mockWorkflow, config: { schedule_minutes: 720 } }}
        isExpanded={true}
      />,
    );
    expect(screen.getByText("A cada 12 horas")).toBeInTheDocument();
  });

  it("avisa quando o workflow esta ativo mas a agenda e manual", () => {
    renderCard(
      <WorkflowCard
        {...defaultProps}
        workflow={{ ...mockWorkflow, config: { schedule_minutes: 0 } }}
        isExpanded={true}
      />,
    );
    expect(screen.getByText(/só roda no clique/i)).toBeInTheDocument();
  });

  it("entrega a nova periodicidade ao salvar pelo seletor", async () => {
    const onUpdateSchedule = vi.fn();
    renderCard(
      <WorkflowCard
        {...defaultProps}
        workflow={{ ...mockWorkflow, config: { schedule_minutes: 360 } }}
        isExpanded={true}
        onUpdateSchedule={onUpdateSchedule}
      />,
    );

    fireEvent.pointerDown(screen.getByLabelText("Agenda do workflow Prospecção SP"), {
      button: 0,
      ctrlKey: false,
      pointerType: "mouse",
    });
    fireEvent.click(await screen.findByRole("option", { name: "A cada 24 horas" }));

    expect(onUpdateSchedule).toHaveBeenCalledWith("wf-1", 1440);
  });
  it("mostra os gatilhos em leitura para quem não pode editar", () => {
    renderCard(
      <WorkflowCard
        {...defaultProps}
        workflow={{
          ...mockWorkflow,
          config: { triggers: [{ event: "lead_criado" }, { event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } }] },
        }}
        isExpanded={true}
        canEdit={false}
      />,
    );

    expect(screen.getByText("Novo lead")).toBeInTheDocument();
    expect(screen.getByText("Negócio mudou de estágio · Só quando ganho")).toBeInTheDocument();
  });

  it("mostra dois gatilhos do mesmo evento com filtros diferentes", () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    renderCard(
      <WorkflowCard
        {...defaultProps}
        workflow={{
          ...mockWorkflow,
          config: {
            triggers: [
              { event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } },
              { event: "negocio_mudou_estagio", filtro: { stage_kind: "lost" } },
            ],
          },
        }}
        isExpanded={true}
        canEdit={false}
      />,
    );

    expect(screen.getByText("Negócio mudou de estágio · Só quando ganho")).toBeInTheDocument();
    expect(screen.getByText("Negócio mudou de estágio · Só quando perdido")).toBeInTheDocument();
    expect(erro.mock.calls.some((args) => String(args[0]).includes("same key"))).toBe(false);
    erro.mockRestore();
  });

  it("não mostra o bloco de leitura quando não há gatilhos", () => {
    renderCard(<WorkflowCard {...defaultProps} isExpanded={true} canEdit={false} />);
    expect(screen.queryByText("Disparar quando:")).not.toBeInTheDocument();
  });

  it("avisa que o e-mail vai falhar só com passo de e-mail e sem conta", () => {
    const comEmail = {
      ...mockWorkflow,
      steps: [{ id: "s1", type: "email", label: "Escrever" }],
    } as unknown as Workflow;
    const aviso = /passo de e-mail vai falhar/;
    const { unmount } = renderCard(<WorkflowCard {...defaultProps} workflow={comEmail} semContaDeEmail />);
    expect(screen.getByText(aviso)).toBeInTheDocument();
    unmount();
    const semPasso = renderCard(<WorkflowCard {...defaultProps} semContaDeEmail />);
    expect(screen.queryByText(aviso)).toBeNull();
    semPasso.unmount();
    renderCard(<WorkflowCard {...defaultProps} workflow={comEmail} />);
    expect(screen.queryByText(aviso)).toBeNull();
  });
});

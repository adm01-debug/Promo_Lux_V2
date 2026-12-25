import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * E048 / I05-A3 — a fila que a tela mostra e a fila que a funcao devolve.
 *
 * A funcao `instagram-worker-health` devolve
 * `queue: { window_hours, by_status, total }`. O painel tratava `queue` como a
 * propria lista de status, entao exibia "window_hours: 24" e "total: 3" — 24
 * aparecia como se fosse uma situacao da fila, e nenhuma tarefa aparecia.
 */

const invoke = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke } },
}));

vi.mock("@/hooks/useActiveOrganization", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const { InstagramEnqueuePanel } = await import("../InstagramEnqueuePanel");

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const RETORNO_REAL = {
  queue: {
    window_hours: 24,
    total: 7,
    by_status: { queued: 4, dead: 2, running: 1 },
  },
};

describe("InstagramEnqueuePanel — E048", () => {
  beforeEach(() => {
    invoke.mockReset();
    invoke.mockResolvedValue({ data: RETORNO_REAL, error: null });
  });

  it("mostra cada status da fila pelo nome", async () => {
    render(<InstagramEnqueuePanel />, { wrapper });
    expect(await screen.findByText(/na fila: 4/)).toBeInTheDocument();
    expect(screen.getByText(/rodando: 1/)).toBeInTheDocument();
    expect(screen.getByText(/dead-letter: 2/)).toBeInTheDocument();
  });

  it("nao trata window_hours e total como se fossem status", async () => {
    render(<InstagramEnqueuePanel />, { wrapper });
    await screen.findByText(/na fila: 4/);
    expect(screen.queryByText(/window_hours/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^total:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/24:/)).not.toBeInTheDocument();
  });

  it("diz o tamanho da fila e a janela em horas", async () => {
    render(<InstagramEnqueuePanel />, { wrapper });
    expect(
      await screen.findByText(/7 tarefa\(s\) nas ultimas 24h/),
    ).toBeInTheDocument();
  });

  it("avisa quando ha tarefa na dead-letter", async () => {
    render(<InstagramEnqueuePanel />, { wrapper });
    expect(
      await screen.findByText(/2 tarefa\(s\) na dead-letter/),
    ).toBeInTheDocument();
  });

  it("fila sem tarefa mostra o vazio, nao zero inventado", async () => {
    invoke.mockResolvedValue({
      data: { queue: { window_hours: 24, total: 0, by_status: {} } },
      error: null,
    });
    render(<InstagramEnqueuePanel />, { wrapper });
    expect(await screen.findByText("Fila vazia.")).toBeInTheDocument();
  });
});

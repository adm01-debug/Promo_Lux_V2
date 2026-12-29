import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const estado = vi.hoisted(() => ({
  rotinas: {
    data: [] as unknown[] | null,
    error: null as { message: string } | null,
  },
  trabalhadores: {
    data: [] as unknown[] | null,
    error: null as { message: string } | null,
  },
  chamadasRpc: [] as Array<{ nome: string; args: unknown }>,
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.order = () => Promise.resolve(estado.trabalhadores);
  return {
    supabase: {
      rpc: (nome: string, args: unknown) => {
        // Portão do administrador da plataforma (E010): aqui ele sempre libera.
        if (nome === "has_role")
          return Promise.resolve({ data: true, error: null });
        estado.chamadasRpc.push({ nome, args });
        return Promise.resolve(estado.rotinas);
      },
      from: () => builder,
    },
  };
});

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));

import { RotinasHttpPanel } from "../RotinasHttpPanel";

function renderPainel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <RotinasHttpPanel />
    </QueryClientProvider>,
  );
}

describe("RotinasHttpPanel — rotinas HTTP do cron ganham tela", () => {
  beforeEach(() => {
    estado.chamadasRpc.length = 0;
    estado.rotinas = { data: [], error: null };
    estado.trabalhadores = { data: [], error: null };
  });

  it("mostra falhas por rotina, com o último erro do banco", async () => {
    estado.rotinas = {
      data: [
        {
          jobname: "latency-alerts",
          chamadas: 10,
          falhas: 4,
          timeouts: 1,
          ultimo_status: 500,
          ultimo_erro: "erro interno",
          ultima_chamada: "2026-12-17T03:00:00Z",
          ultima_falha: "2026-12-17T02:50:00Z",
        },
        {
          jobname: "message-dispatch-5min",
          chamadas: 20,
          falhas: 0,
          timeouts: 0,
          ultimo_status: 200,
          ultimo_erro: null,
          ultima_chamada: "2026-12-17T03:05:00Z",
          ultima_falha: null,
        },
      ],
      error: null,
    };

    renderPainel();

    expect(await screen.findByText("latency-alerts")).toBeInTheDocument();
    expect(screen.getByText(/4 falha\(s\) \(40%\)/)).toBeInTheDocument();
    expect(screen.getByText(/1 por tempo esgotado/)).toBeInTheDocument();
    expect(screen.getByText(/Último erro: erro interno/)).toBeInTheDocument();
    expect(screen.getByText("HTTP 500")).toBeInTheDocument();
    expect(
      screen.getByText("1 de 2 rotina(s) com falha nesta janela."),
    ).toBeInTheDocument();
    expect(screen.getByText("OK")).toBeInTheDocument();
  });

  it("a janela escolhida vai para a RPC", async () => {
    renderPainel();

    await waitFor(() => expect(estado.chamadasRpc.length).toBeGreaterThan(0));
    expect(estado.chamadasRpc[0]).toEqual({
      nome: "cron_http_resumo",
      args: { p_horas: 24 },
    });

    fireEvent.click(await screen.findByRole("button", { name: "7 dias" }));

    await waitFor(() => {
      expect(
        estado.chamadasRpc.some(
          (c) => (c.args as { p_horas: number }).p_horas === 168,
        ),
      ).toBe(true);
    });
  });

  it("recusa do banco aparece como erro, nao como 'nenhuma chamada'", async () => {
    estado.rotinas = {
      data: null,
      error: { message: "permission denied for function cron_http_resumo" },
    };

    renderPainel();

    expect(
      await screen.findByText(
        /Não foi possível carregar as chamadas HTTP das rotinas/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Nenhuma chamada HTTP de rotina registrada/),
    ).not.toBeInTheDocument();
  });

  it("lista os trabalhadores da raspagem e marca o ocioso", async () => {
    estado.trabalhadores = {
      data: [
        {
          worker_name: "gmaps-worker",
          next_run_at: "2026-12-17T03:10:00Z",
          last_run_at: "2026-12-17T03:05:00Z",
          last_batch_size: 10,
          consecutive_empty_batches: 0,
          updated_at: "2026-12-17T03:05:00Z",
        },
        {
          worker_name: "instagram-worker",
          next_run_at: "2026-12-17T03:10:00Z",
          last_run_at: null,
          last_batch_size: 0,
          consecutive_empty_batches: 9,
          updated_at: "2026-12-17T03:05:00Z",
        },
      ],
      error: null,
    };

    renderPainel();

    expect(await screen.findByText("gmaps-worker")).toBeInTheDocument();
    expect(screen.getByText("instagram-worker")).toBeInTheDocument();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByText("Ocioso")).toBeInTheDocument();
    expect(
      screen.getByText(/9 lote\(s\) vazio\(s\) seguido\(s\)/),
    ).toBeInTheDocument();
  });
});

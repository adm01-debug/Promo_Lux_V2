import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CircuitBreakerSnapshot } from "@/hooks/useCircuitBreakerAlerts";
import {
  periodoCoberto,
  resumirPorServico,
  serieDeFalhas,
} from "../circuitBreakerHistory";

const consulta = vi.hoisted(() => ({
  resposta: {
    data: [] as unknown[] | null,
    error: null as { message: string } | null,
  },
  tabela: "",
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  for (const m of ["select", "gte", "order"]) builder[m] = () => builder;
  builder.limit = () => Promise.resolve(consulta.resposta);
  return {
    supabase: {
      from: (t: string) => {
        consulta.tabela = t;
        return builder;
      },
    },
  };
});

vi.mock("recharts", async () => {
  const real = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...real,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 200 }}>{children}</div>
    ),
  };
});

import { CircuitBreakerHistoryCard } from "../CircuitBreakerHistoryCard";

const snap = (
  service_name: string,
  captured_at: string,
  state: string,
  failure_count: number,
): CircuitBreakerSnapshot => ({
  id: `${service_name}-${captured_at}`,
  captured_at,
  service_name,
  state,
  failure_count,
  threshold: 5,
  opened_at: null,
  last_failure_at: null,
});

const amostras = [
  snap("gmaps", "2026-12-14T10:00:00Z", "closed", 0),
  snap("gmaps", "2026-12-14T10:05:00Z", "open", 5),
  snap("gmaps", "2026-12-14T10:10:00Z", "half-open", 5),
  snap("gmaps", "2026-12-14T10:15:00Z", "closed", 0),
  snap("lusha", "2026-12-14T10:00:00Z", "closed", 1),
  snap("lusha", "2026-12-14T10:05:00Z", "closed", 2),
];

describe("circuitBreakerHistory", () => {
  it("resume tempo degradado, aberturas e pico por serviço", () => {
    const [gmaps, lusha] = resumirPorServico([...amostras].reverse());
    expect(gmaps).toMatchObject({
      servico: "gmaps",
      amostras: 4,
      fracaoDegradado: 0.5,
      aberturas: 1,
      maxFalhas: 5,
      ultimoEstado: "closed",
    });
    expect(lusha).toMatchObject({
      servico: "lusha",
      fracaoDegradado: 0,
      aberturas: 0,
      maxFalhas: 2,
    });
  });

  it("agrupa capturas do mesmo minuto num ponto da série", () => {
    const serie = serieDeFalhas(amostras);
    expect(serie).toHaveLength(4);
    expect(serie[1]).toMatchObject({ gmaps: 5, lusha: 2 });
  });

  it("informa o período realmente coberto", () => {
    expect(periodoCoberto([])).toBeNull();
    expect(periodoCoberto(amostras)).toEqual({
      de: "2026-12-14T10:00:00Z",
      ate: "2026-12-14T10:15:00Z",
    });
  });
});

function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <CircuitBreakerHistoryCard />
    </QueryClientProvider>,
  );
}

describe("CircuitBreakerHistoryCard", () => {
  beforeEach(() => {
    consulta.resposta = { data: [], error: null };
  });

  it("lê circuit_breaker_snapshots e mostra o resumo por serviço", async () => {
    consulta.resposta = { data: amostras, error: null };
    renderCard();
    expect(await screen.findByText("gmaps")).toBeInTheDocument();
    expect(consulta.tabela).toBe("circuit_breaker_snapshots");
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText(/6 capturas de/)).toBeInTheDocument();
  });

  it("mostra estado vazio sem capturas", async () => {
    renderCard();
    expect(
      await screen.findByText("Nenhuma captura dos disjuntores neste período."),
    ).toBeInTheDocument();
  });

  it("mostra erro em vez de vazio quando a consulta falha", async () => {
    consulta.resposta = { data: null, error: { message: "permissão negada" } };
    renderCard();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "permissão negada",
    );
  });
});

import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";

const cenario = vi.hoisted(() => ({
  data: null as unknown,
  error: null as { message: string } | null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: vi.fn(async () => ({ data: cenario.data, error: cenario.error })) },
}));

import { ExposicaoDeVisitanteCard } from "../ExposicaoDeVisitanteCard";

function renderizar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ExposicaoDeVisitanteCard />
    </QueryClientProvider>,
  );
}

const base = {
  verificado_em: "2026-12-17T10:00:00.000Z",
  tabelas_legiveis: 0,
  tabelas_legiveis_nomes: [],
  tabelas_com_escrita: 0,
  tabelas_com_escrita_nomes: [],
  funcoes_publicas: ["get_public_status", "get_survey_by_token"],
};

describe("ExposicaoDeVisitanteCard (A-016)", () => {
  beforeEach(() => {
    cenario.data = null;
    cenario.error = null;
  });

  it("diz que nada esta aberto quando a contagem e zero", async () => {
    cenario.data = base;
    renderizar();
    expect(await screen.findByText("Nada aberto sem login")).toBeInTheDocument();
    expect(screen.getByText(/get_public_status/)).toBeInTheDocument();
  });

  it("acusa tabela legivel sem login e lista o nome", async () => {
    cenario.data = { ...base, tabelas_legiveis: 2, tabelas_legiveis_nomes: ["api_keys", "audit_logs"] };
    renderizar();
    expect(await screen.findByText("Há tabela aberta sem login")).toBeInTheDocument();
    expect(screen.getByText(/api_keys, audit_logs/)).toBeInTheDocument();
  });

  it("acusa tabela gravavel sem login", async () => {
    cenario.data = { ...base, tabelas_com_escrita: 1, tabelas_com_escrita_nomes: ["auth_rate_limits"] };
    renderizar();
    expect(await screen.findByText("Graváveis sem login")).toBeInTheDocument();
  });

  it("explica a recusa para quem nao e admin de plataforma", async () => {
    cenario.error = { message: "Somente administrador da plataforma pode ver a exposicao de visitante" };
    renderizar();
    expect(await screen.findByText(/Só o administrador da plataforma vê este cartão/)).toBeInTheDocument();
  });
});

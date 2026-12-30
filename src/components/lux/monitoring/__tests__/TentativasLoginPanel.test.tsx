import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rpc = vi.hoisted(() => vi.fn());
const acesso = vi.hoisted(() => ({ permitido: true }));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/hooks/usePermissions", () => ({
  useCan: () => acesso.permitido,
  usePermissions: () => ({ can: () => acesso.permitido }),
}));

import { TentativasLoginPanel } from "../TentativasLoginPanel";

const base = {
  criado_em: "2026-12-23T12:00:00Z",
  ultima_em: "2026-12-23T12:00:00Z",
  conta_existe: true,
  ip: "203.0.113.7",
  user_agent: "Chrome",
  metodo: "password",
  repeticoes: 1,
  total_sucesso: 7,
  total_falha: 3,
  total_bloqueado: 1,
  total_linhas: 2,
};

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <TentativasLoginPanel />
    </QueryClientProvider>,
  );
}

describe("TentativasLoginPanel (AU13)", () => {
  beforeEach(() => {
    rpc.mockReset();
    acesso.permitido = true;
  });

  it("mostra quem tentou, o resultado e os totais do período", async () => {
    rpc.mockResolvedValue({
      data: [
        { ...base, id: "1", email: "ana@x.com", resultado: "sucesso" },
        { ...base, id: "2", email: "robo@x.com", resultado: "bloqueado", repeticoes: 9, conta_existe: false },
      ],
      error: null,
    });
    montar();
    expect(await screen.findByText("ana@x.com")).toBeInTheDocument();
    expect(screen.getByText("Entrou")).toBeInTheDocument();
    expect(screen.getByText("Bloqueado 9×")).toBeInTheDocument();
    expect(screen.getByText(/conta inexistente/)).toBeInTheDocument();
    expect(screen.getByText(/7 entraram, 3 não entraram e 1 bloqueio/)).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith("read_login_attempts_pagina", {
      _org_id: "org-1",
      _horas: 168,
      _resultado: undefined,
      _limite: 50,
      _deslocamento: 0,
    });
  });

  it("D193: histórico guardado para sempre pagina em vez de cortar em 200 linhas", async () => {
    const many = Array.from({ length: 50 }, (_, i) => ({
      ...base,
      id: `id-${i}`,
      email: `pessoa${i}@x.com`,
      resultado: "sucesso",
      total_linhas: 120,
    }));
    rpc.mockResolvedValue({ data: many, error: null });
    montar();
    expect(await screen.findByText("pessoa0@x.com")).toBeInTheDocument();
    expect(screen.getByText(/1–50 de 120 registro/)).toBeInTheDocument();

    rpc.mockResolvedValue({
      data: [{ ...base, id: "p1", email: "pagina2@x.com", resultado: "falha", total_linhas: 120 }],
      error: null,
    });
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    expect(await screen.findByText("pagina2@x.com")).toBeInTheDocument();
    await waitFor(() =>
      expect(rpc).toHaveBeenLastCalledWith("read_login_attempts_pagina", {
        _org_id: "org-1",
        _horas: 168,
        _resultado: undefined,
        _limite: 50,
        _deslocamento: 50,
      }),
    );
    expect(screen.getByText(/51–100 de 120 registro/)).toBeInTheDocument();
  });

  it("D193: trocar o período volta para a primeira página", async () => {
    rpc.mockResolvedValue({
      data: Array.from({ length: 50 }, (_, i) => ({ ...base, id: `i-${i}`, email: `a${i}@x.com`, resultado: "sucesso", total_linhas: 120 })),
      error: null,
    });
    montar();
    await screen.findByText("a0@x.com");
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    await waitFor(() =>
      expect(rpc).toHaveBeenLastCalledWith(
        "read_login_attempts_pagina",
        expect.objectContaining({ _deslocamento: 50 }),
      ),
    );
    fireEvent.click(screen.getByRole("combobox", { name: "Período" }));
    fireEvent.click(await screen.findByRole("option", { name: "Últimas 24 h" }));
    await waitFor(() =>
      expect(rpc).toHaveBeenLastCalledWith(
        "read_login_attempts_pagina",
        expect.objectContaining({ _horas: 24, _deslocamento: 0 }),
      ),
    );
  });

  it("erro do servidor aparece como erro, não como lista vazia", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("falhou no banco") });
    montar();
    expect(await screen.findByText(/falhou no banco/)).toBeInTheDocument();
    expect(screen.queryByText("Nenhuma tentativa de login")).not.toBeInTheDocument();
  });

  it("não-administrador não vê nada", () => {
    acesso.permitido = false;
    rpc.mockResolvedValue({ data: [], error: null });
    montar();
    expect(screen.getByText(/Acesso restrito a administradores/)).toBeInTheDocument();
  });
});

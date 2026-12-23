import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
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
    expect(rpc).toHaveBeenCalledWith("read_login_attempts", {
      _org_id: "org-1",
      _horas: 168,
      _resultado: undefined,
      _limite: 200,
    });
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

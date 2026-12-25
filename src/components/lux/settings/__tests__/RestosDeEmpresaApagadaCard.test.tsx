import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmarAceitando } from "@/test/confirmarAceitando";

const rpc = vi.hoisted(() => vi.fn());
const toastErro = vi.hoisted(() => vi.fn());
const toastOk = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("sonner", () => ({ toast: { success: toastOk, error: toastErro } }));

import { RestosDeEmpresaApagadaCard } from "../RestosDeEmpresaApagadaCard";

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ConfirmarAceitando>
        <RestosDeEmpresaApagadaCard />
      </ConfirmarAceitando>
    </QueryClientProvider>,
  );
}

const comRestos = {
  verificado_em: "2026-12-17T10:00:00.000Z",
  restos_totais: 322,
  tabelas_com_resto: 2,
  chaves_nao_validadas: 35,
  detalhe: [
    { tabela: "audit_logs", coluna: "organization_id", restos: 310, chave_validada: false, constraint: "fk1" },
    { tabela: "lusha_contacts", coluna: "organization_id", restos: 12, chave_validada: false, constraint: "fk2" },
    { tabela: "companies", coluna: "organization_id", restos: 0, chave_validada: false, constraint: "fk3" },
  ],
};

describe("RestosDeEmpresaApagadaCard (A-030)", () => {
  beforeEach(() => {
    rpc.mockReset();
    toastOk.mockReset();
    toastErro.mockReset();
  });

  it("mostra quantos restos existem e em quais tabelas", async () => {
    rpc.mockResolvedValue({ data: comRestos, error: null });
    montar();
    expect(await screen.findByText("322 resto(s)")).toBeInTheDocument();
    expect(screen.getByText("audit_logs: 310")).toBeInTheDocument();
    expect(screen.getByText("lusha_contacts: 12")).toBeInTheDocument();
    // Tabela sem resto nao polui a lista.
    expect(screen.queryByText(/companies:/)).toBeNull();
  });

  it("limpa sob clique e informa o que foi tratado", async () => {
    rpc.mockImplementation((nome: string) =>
      nome === "limpar_restos_de_empresa_apagada"
        ? Promise.resolve({ data: { confirmado: true, registros_afetados: 322, chaves_validadas: 35 }, error: null })
        : Promise.resolve({ data: comRestos, error: null }),
    );
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /Limpar restos/ }));
    await waitFor(() => expect(toastOk).toHaveBeenCalled());
    expect(rpc).toHaveBeenCalledWith("limpar_restos_de_empresa_apagada", { _confirmar: true });
    expect(toastOk.mock.calls[0][0]).toContain("322");
  });

  it("sem resto, nao oferece limpeza", async () => {
    rpc.mockResolvedValue({
      data: { ...comRestos, restos_totais: 0, tabelas_com_resto: 0, chaves_nao_validadas: 0, detalhe: [] },
      error: null,
    });
    montar();
    expect(await screen.findByText("Nenhum resto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Limpar restos/ })).toBeDisabled();
  });

  it("explica a recusa de quem nao e administrador da plataforma", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "Proibido: requer service_role ou administrador da plataforma (login=x, uid=y)" },
    });
    montar();
    expect(
      await screen.findByText(/Só o administrador da plataforma vê este cartão/),
    ).toBeInTheDocument();
  });
});

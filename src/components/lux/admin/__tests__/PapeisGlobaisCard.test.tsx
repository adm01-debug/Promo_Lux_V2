import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

const rpc = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());
const toastSuccess = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("sonner", () => ({
  toast: { error: toastError, success: toastSuccess },
}));

const { PapeisGlobaisCard } = await import("../PapeisGlobaisCard");

const UUID_VALIDO = "22222222-2222-2222-2222-222222222222";

const renderizar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>
        <PapeisGlobaisCard />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
};

const listaPadrao = {
  data: [{ user_id: "11111111-1111-1111-1111-111111111111", email: "admin@teste.com", roles: ["admin"] }],
  error: null,
};

beforeEach(() => {
  rpc.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
});

describe("PapeisGlobaisCard (A-112)", () => {
  it("mostra os papeis vindos do banco", async () => {
    rpc.mockResolvedValue(listaPadrao);
    renderizar();

    expect(await screen.findByText("admin@teste.com")).toBeInTheDocument();
    // "Administrador" também é opção do seletor; o que prova a linha é o botão
    // de revogar daquele e-mail.
    expect(
      screen.getByRole("button", { name: /Revogar Administrador de admin@teste.com/i }),
    ).toBeInTheDocument();
  });

  it("so concede com UUID valido e chama a RPC com o papel escolhido", async () => {
    rpc.mockResolvedValue(listaPadrao);
    renderizar();
    await screen.findByText("admin@teste.com");

    const botao = screen.getByRole("button", { name: /conceder/i });
    expect(botao).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/ID do usuário/i), { target: { value: "nao-e-uuid" } });
    expect(botao).toBeDisabled();
    expect(screen.getByText(/precisa ser o UUID/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/ID do usuário/i), { target: { value: UUID_VALIDO } });
    fireEvent.change(screen.getByLabelText("Papel"), { target: { value: "sdr" } });
    expect(botao).toBeEnabled();

    fireEvent.click(botao);

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("admin_conceder_papel_global", {
        p_user_id: UUID_VALIDO,
        p_role: "sdr",
      }),
    );
  });

  it("pede confirmacao antes de revogar e mostra a recusa do banco", async () => {
    rpc.mockResolvedValue(listaPadrao);
    renderizar();
    await screen.findByText("admin@teste.com");

    fireEvent.click(
      screen.getByRole("button", { name: /Revogar Administrador de admin@teste.com/i }),
    );
    await screen.findByText(/perde o papel Administrador/i);
    // Sem confirmar, nada é gravado.
    expect(rpc).toHaveBeenCalledTimes(1);

    rpc.mockResolvedValue({
      data: null,
      error: { message: "a plataforma ficaria sem administrador" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revogar papel" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível revogar o papel",
        { description: "a plataforma ficaria sem administrador" },
      ),
    );
  });

  it("exibe a recusa quando quem abriu nao e administrador da plataforma", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "somente administrador da plataforma" },
    });
    renderizar();

    expect(
      await screen.findByText("somente administrador da plataforma"),
    ).toBeInTheDocument();
  });
});

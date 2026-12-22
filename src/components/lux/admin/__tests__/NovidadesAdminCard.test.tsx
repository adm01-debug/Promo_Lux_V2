import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

const rpc = vi.hoisted(() => vi.fn());
const limit = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());
const toastSuccess = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc, from: () => ({ select: () => ({ order: () => ({ limit }) }) }) },
}));
vi.mock("sonner", () => ({ toast: { error: toastError, success: toastSuccess } }));

const { NovidadesAdminCard } = await import("../NovidadesAdminCard");

const NOVIDADE = {
  id: "id-1",
  slug: "mapa",
  title: "Mapa de empresas",
  body: "corpo antigo",
  category: "feature",
  version: "2.1.0",
  published_at: "2026-12-01T00:00:00Z",
};

const renderizar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>
        <NovidadesAdminCard />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  rpc.mockReset();
  limit.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
  limit.mockResolvedValue({ data: [NOVIDADE], error: null });
});

describe("NovidadesAdminCard (A-112)", () => {
  it("publica uma novidade nova pela RPC", async () => {
    renderizar();
    await screen.findByText("Mapa de empresas");

    const publicar = screen.getByRole("button", { name: /publicar/i });
    expect(publicar).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Identificador/i), {
      target: { value: "linha-do-tempo" },
    });
    fireEvent.change(screen.getByLabelText(/^Título$/i), {
      target: { value: "Linha do tempo" },
    });
    fireEvent.change(screen.getByLabelText("Categoria"), {
      target: { value: "improvement" },
    });
    expect(publicar).toBeEnabled();

    rpc.mockResolvedValue({ data: {}, error: null });
    fireEvent.click(publicar);

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("admin_salvar_novidade", {
        p_slug: "linha-do-tempo",
        p_title: "Linha do tempo",
        p_body: "",
        p_category: "improvement",
        p_version: null,
        p_published_at: null,
      }),
    );
  });

  it("editar reescreve pelo mesmo slug e preserva a data de publicacao", async () => {
    renderizar();
    await screen.findByText("Mapa de empresas");

    fireEvent.click(screen.getByRole("button", { name: /Editar Mapa de empresas/i }));
    expect(screen.getByLabelText(/Identificador/i)).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/^Texto$/i), {
      target: { value: "corpo novo" },
    });

    rpc.mockResolvedValue({ data: {}, error: null });
    fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("admin_salvar_novidade", {
        p_slug: "mapa",
        p_title: "Mapa de empresas",
        p_body: "corpo novo",
        p_category: "feature",
        p_version: "2.1.0",
        p_published_at: "2026-12-01T00:00:00Z",
      }),
    );
  });

  it("apagar pede confirmacao antes de chamar o banco", async () => {
    renderizar();
    await screen.findByText("Mapa de empresas");

    fireEvent.click(screen.getByRole("button", { name: /Apagar Mapa de empresas/i }));
    await screen.findByText(/some do sino de novidades/i);
    expect(rpc).not.toHaveBeenCalled();

    rpc.mockResolvedValue({ data: { deleted: true }, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Apagar novidade" }));

    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith("admin_apagar_novidade", { p_id: "id-1" }),
    );
  });

  it("mostra a recusa do banco ao salvar sem ser administrador", async () => {
    renderizar();
    await screen.findByText("Mapa de empresas");

    fireEvent.change(screen.getByLabelText(/Identificador/i), {
      target: { value: "x" },
    });
    fireEvent.change(screen.getByLabelText(/^Título$/i), { target: { value: "X" } });

    rpc.mockResolvedValue({
      data: null,
      error: { message: "somente administrador da plataforma" },
    });
    fireEvent.click(screen.getByRole("button", { name: /publicar/i }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Não foi possível salvar a novidade", {
        description: "somente administrador da plataforma",
      }),
    );
  });
});

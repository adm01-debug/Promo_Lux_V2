import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

const mocks = vi.hoisted(() => ({
  criar: vi.fn(),
  atualizar: vi.fn(),
  excluir: vi.fn(),
  can: vi.fn((_acao: string) => true),
}));

const avaliacao = {
  id: "r1",
  company_id: "c1",
  external_id: null as string | null,
  author_name: "João",
  author_avatar: null as string | null,
  rating: 5,
  comment: "Excelente atendimento",
  owner_response: null as string | null,
  reviewed_at: new Date().toISOString(),
  raw_data: null,
  created_at: new Date().toISOString(),
};

vi.mock("@/hooks/useCompanyReviews", () => ({
  useCompanyReviews: () => ({ data: [avaliacao], isLoading: false }),
  useCompanyReviewMutations: () => ({
    criar: { mutate: mocks.criar, isPending: false },
    atualizar: { mutate: mocks.atualizar, isPending: false },
    excluir: { mutate: mocks.excluir, isPending: false },
  }),
}));

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ can: mocks.can }),
}));

const { CompanyReviewsList } = await import("../CompanyReviewsList");

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={qc}>
    <ConfirmProvider>{children}</ConfirmProvider>
  </QueryClientProvider>
);

beforeEach(() => {
  mocks.criar.mockClear();
  mocks.atualizar.mockClear();
  mocks.excluir.mockClear();
  mocks.can.mockClear();
  mocks.can.mockReturnValue(true);
});

describe("CompanyReviewsList — escrita de avaliações (ST2)", () => {
  it("registra uma avaliação nova com autor, nota e comentário", async () => {
    render(<CompanyReviewsList companyId="c1" />, { wrapper });

    fireEvent.click(screen.getByRole("button", { name: /Nova avaliação/ }));
    fireEvent.change(screen.getByLabelText("Autor"), { target: { value: "Maria Souza" } });
    fireEvent.click(screen.getByRole("button", { name: "4 estrelas" }));
    fireEvent.change(screen.getByLabelText("Comentário"), { target: { value: "Entrega no prazo" } });
    fireEvent.click(screen.getByRole("button", { name: /Registrar/ }));

    await waitFor(() =>
      expect(mocks.criar).toHaveBeenCalledWith(
        { author_name: "Maria Souza", rating: 4, comment: "Entrega no prazo" },
        expect.objectContaining({ onSuccess: expect.any(Function) }),
      ),
    );
  });

  it("edita a avaliação existente levando o id junto", async () => {
    render(<CompanyReviewsList companyId="c1" />, { wrapper });

    fireEvent.click(screen.getByTitle("Editar avaliação"));
    expect(screen.getByLabelText("Autor")).toHaveValue("João");
    fireEvent.change(screen.getByLabelText("Comentário"), { target: { value: "Revisado" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar/ }));

    await waitFor(() =>
      expect(mocks.atualizar).toHaveBeenCalledWith(
        { id: "r1", author_name: "João", rating: 5, comment: "Revisado" },
        expect.objectContaining({ onSuccess: expect.any(Function) }),
      ),
    );
  });

  it("só remove depois da confirmação", async () => {
    render(<CompanyReviewsList companyId="c1" />, { wrapper });

    fireEvent.click(screen.getByTitle("Remover avaliação"));
    expect(mocks.excluir).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Remover" }));

    await waitFor(() => expect(mocks.excluir).toHaveBeenCalledWith("r1"));
  });

  it("esconde criação, edição e exclusão para quem não tem permissão", () => {
    mocks.can.mockReturnValue(false);
    render(<CompanyReviewsList companyId="c1" />, { wrapper });

    expect(screen.queryByRole("button", { name: /Nova avaliação/ })).toBeNull();
    expect(screen.queryByTitle("Editar avaliação")).toBeNull();
    expect(screen.queryByTitle("Remover avaliação")).toBeNull();
  });
});
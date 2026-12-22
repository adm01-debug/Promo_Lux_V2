import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

/**
 * A-124: "Pedidos LGPD do titular sem teste do fluxo." O painel pelo qual o
 * próprio titular pede a eliminação da conta (art. 18, VI) não tinha teste:
 * nada garantia que o botão só libera com a frase de confirmação, que o pedido
 * pendente mostra prazo e andamento, nem que dá para cancelar enquanto pendente.
 */
const estado = vi.hoisted(() => ({
  request: null as Record<string, unknown> | null,
  isLoading: false,
  isError: false,
  andamento: [] as Record<string, unknown>[],
  requestMutate: vi.fn(),
  cancelMutate: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock("@/hooks/useAccountDeletion", () => ({
  DELETION_CONFIRMATION_PHRASE: "EXCLUIR MINHA CONTA",
  DSAR_STATUS_LABEL: {
    pending: "Aguardando atendimento",
    processing: "Em atendimento",
    completed: "Atendido",
    rejected: "Recusado",
  },
  useAccountDeletion: () => ({
    request: estado.request,
    isLoading: estado.isLoading,
    isError: estado.isError,
    refetch: estado.refetch,
    requestDeletion: { mutate: estado.requestMutate, isPending: false },
    cancelDeletion: { mutate: estado.cancelMutate, isPending: false },
  }),
  useDeletionDsarStatus: () => ({ data: estado.andamento }),
}));

import { AccountDeletionPanel } from "../AccountDeletionPanel";

const pedidoPendente = {
  status: "pending",
  requestId: "req-1",
  requestedAt: "2026-12-01T10:00:00Z",
  dueAt: "2026-12-31T10:00:00Z",
  cancelledAt: null,
  completedAt: null,
  organizationsNotified: 2,
  organizationsPending: 1,
  daysRemaining: 14,
};

describe("AccountDeletionPanel", () => {
  beforeEach(() => {
    estado.request = null;
    estado.isLoading = false;
    estado.isError = false;
    estado.andamento = [];
    estado.requestMutate.mockReset();
    estado.cancelMutate.mockReset();
    estado.refetch.mockReset();
  });

  it("só libera o botão depois da frase exata de confirmação", () => {
    render(<AccountDeletionPanel />);
    const botao = screen.getByRole("button", { name: /Excluir minha conta/i });
    expect(botao).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Para confirmar, digite/i), {
      target: { value: "excluir" },
    });
    expect(botao).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Para confirmar, digite/i), {
      target: { value: "excluir minha conta" },
    });
    // Comparação é em maiúsculas: digitar minúsculo também vale.
    expect(botao).toBeEnabled();
  });

  it("confirmar no diálogo envia a frase em maiúsculas e o motivo", async () => {
    render(<AccountDeletionPanel />);
    fireEvent.change(screen.getByLabelText(/Motivo/i), { target: { value: "não uso mais" } });
    fireEvent.change(screen.getByLabelText(/Para confirmar, digite/i), {
      target: { value: " excluir minha conta " },
    });
    fireEvent.click(screen.getByRole("button", { name: /Excluir minha conta/i }));

    const confirmar = await screen.findByRole("button", { name: /Confirmar pedido/i });
    fireEvent.click(confirmar);

    await waitFor(() => expect(estado.requestMutate).toHaveBeenCalledTimes(1));
    expect(estado.requestMutate.mock.calls[0][0]).toEqual({
      confirmation: "EXCLUIR MINHA CONTA",
      reason: "não uso mais",
    });
  });

  it("avisa, antes de confirmar, que nada é apagado agora e que depois é irreversível", async () => {
    render(<AccountDeletionPanel />);
    fireEvent.change(screen.getByLabelText(/Para confirmar, digite/i), {
      target: { value: "EXCLUIR MINHA CONTA" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Excluir minha conta/i }));

    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo).toHaveTextContent(/30 dias/);
    expect(dialogo).toHaveTextContent(/Nada é apagado agora/i);
    expect(dialogo).toHaveTextContent(/irreversível/i);
  });

  it("pedido pendente mostra prazo, quantas organizações faltam e o andamento de cada uma", () => {
    estado.request = pedidoPendente;
    estado.andamento = [
      {
        requestId: "d-1",
        organizationName: "Acme",
        requestType: "erasure",
        status: "pending",
        createdAt: null,
        dueAt: null,
        completedAt: null,
        daysRemaining: 14,
      },
      {
        requestId: "d-2",
        organizationName: "Beta",
        requestType: "erasure",
        status: "completed",
        createdAt: null,
        dueAt: null,
        completedAt: null,
        daysRemaining: 0,
      },
    ];

    render(<AccountDeletionPanel />);

    expect(screen.getByText(/Eliminação em andamento/i)).toBeInTheDocument();
    expect(screen.getByText(/14 dia\(s\) restante\(s\)/)).toBeInTheDocument();
    expect(screen.getByText(/1 de 2 organização\(ões\) ainda não atenderam/i)).toBeInTheDocument();
    // A-157: o prazo passou a ser executado por cron; a tela precisa dizer isso.
    expect(
      screen.getByText(/Vencido o prazo, a eliminação é executada automaticamente/i),
    ).toBeInTheDocument();
    // O título da lista vinha com caracteres quebrados ("organiza??o") na tela.
    expect(screen.getByText("Andamento por organização")).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Aguardando atendimento")).toBeInTheDocument();
    expect(screen.getByText("Atendido")).toBeInTheDocument();
  });

  it("titular sem organização recebe a explicação do encarregado, não o contador", () => {
    estado.request = { ...pedidoPendente, organizationsNotified: 0, organizationsPending: 0 };
    render(<AccountDeletionPanel />);
    expect(
      screen.getByText(/eliminação do seu perfil é executada automaticamente quando o prazo vencer/i),
    ).toBeInTheDocument();
  });

  it("enquanto pendente, o próprio titular cancela o pedido", async () => {
    estado.request = pedidoPendente;
    render(<AccountDeletionPanel />);
    fireEvent.click(screen.getByRole("button", { name: /Cancelar pedido e manter minha conta/i }));
    await waitFor(() => expect(estado.cancelMutate).toHaveBeenCalledTimes(1));
    // Cancelar não abre diálogo: o caminho reversível é o fácil.
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("pedido concluído ou cancelado aparece no histórico e o formulário volta", () => {
    estado.request = { ...pedidoPendente, status: "completed", completedAt: "2026-11-20T10:00:00Z" };
    const { unmount } = render(<AccountDeletionPanel />);
    expect(screen.getByText(/Pedido anterior concluído em 20\/11\/2026/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Excluir minha conta/i })).toBeInTheDocument();
    unmount();

    estado.request = { ...pedidoPendente, status: "cancelled", cancelledAt: "2026-11-25T10:00:00Z" };
    render(<AccountDeletionPanel />);
    expect(screen.getByText(/Pedido anterior cancelado em 25\/11\/2026/)).toBeInTheDocument();
  });

  it("falha de leitura mostra erro e botão de tentar de novo", () => {
    estado.isError = true;
    render(<AccountDeletionPanel />);
    expect(screen.getByText(/Não foi possível carregar a situação/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/i }));
    expect(estado.refetch).toHaveBeenCalledTimes(1);
  });
});

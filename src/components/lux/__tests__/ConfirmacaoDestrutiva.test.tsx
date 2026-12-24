import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-094 — ação destrutiva pergunta antes.
 *
 * Revogar/excluir chave de API e encerrar sessão disparavam a mutação direto no
 * `onClick`. Aqui cada botão é clicado duas vezes: cancelando (nada acontece) e
 * confirmando (a mutação roda).
 */

const revokeKey = vi.hoisted(() => vi.fn());
const deleteKey = vi.hoisted(() => vi.fn());
const revokeSession = vi.hoisted(() => vi.fn());
const revokeOthers = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useApiKeys", () => ({
  useApiKeys: () => ({
    data: [
      {
        id: "k1",
        name: "Chave do Bitrix",
        prefix: "lux_abc1234",
        scopes: ["read"],
        active: true,
        created_at: "2026-12-01T00:00:00Z",
        last_used_at: null,
      },
    ],
    createKey: { mutateAsync: vi.fn(), isPending: false },
    revokeKey: { mutate: revokeKey, isPending: false },
    deleteKey: { mutate: deleteKey, isPending: false },
  }),
  useApiKeyRateUsage: () => ({ data: new Map() }),
  useQuotaDaApi: () => ({ data: undefined }),
}));

vi.mock("@/hooks/useActiveSessions", () => ({
  useActiveSessions: () => ({
    sessions: [
      {
        id: "s1",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-16T00:00:00Z",
        user_agent: "Mozilla/5.0",
        ip: "1.2.3.4",
        is_current: false,
      },
    ],
    isLoading: false,
    error: null,
    revokeSession,
    revokeOthers,
    isSaving: false,
  }),
  describeUserAgent: () => "Chrome no Windows",
}));

const { ApiKeysPanel } = await import("../integrations/ApiKeysPanel");
const { ActiveSessionsPanel } = await import("../settings/ActiveSessionsPanel");

const renderizar = (ui: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  revokeKey.mockReset();
  deleteKey.mockReset();
  revokeSession.mockReset();
  revokeOthers.mockReset();
});

describe("confirmação em ação destrutiva (A-094)", () => {
  it("revogar chave: cancelar não revoga, confirmar revoga", async () => {
    renderizar(<ApiKeysPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Revogar a chave Chave do Bitrix/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(revokeKey).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Revogar a chave Chave do Bitrix/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Revogar chave" }));
    await waitFor(() => expect(revokeKey).toHaveBeenCalledWith("k1"));
  });

  it("excluir chave: pergunta antes e nomeia a chave", async () => {
    renderizar(<ApiKeysPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Excluir a chave Chave do Bitrix/i }));
    expect(await screen.findByText(/A chave "Chave do Bitrix" some da lista/)).toBeInTheDocument();
    expect(deleteKey).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir chave" }));
    await waitFor(() => expect(deleteKey).toHaveBeenCalledWith("k1"));
  });

  it("encerrar sessão: cancelar mantém a sessão viva", async () => {
    renderizar(<ActiveSessionsPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Encerrar$/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(revokeSession).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Encerrar$/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Encerrar sessão" }));
    await waitFor(() => expect(revokeSession).toHaveBeenCalledWith("s1"));
  });

  it("sair dos outros dispositivos também pergunta", async () => {
    renderizar(<ActiveSessionsPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Sair dos outros dispositivos/i }));
    expect(await screen.findByText(/Todas as outras sessões caem/)).toBeInTheDocument();
    expect(revokeOthers).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Encerrar sessões" }));
    await waitFor(() => expect(revokeOthers).toHaveBeenCalled());
  });
});

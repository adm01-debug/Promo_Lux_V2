import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

const estado = vi.hoisted(() => ({
  leitura: {
    data: { enforced: false, is_admin: true } as unknown,
    error: null as { message: string } | null,
  },
  escrita: { error: null as { message: string } | null },
  chamadas: [] as Array<{ nome: string; args: unknown }>,
}));

const toastSpy = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/aviso", () => ({ toast: toastSpy }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (nome: string, args?: unknown) => {
      estado.chamadas.push({ nome, args });
      if (nome === "set_require_admin_mfa_flag") {
        return Promise.resolve({ data: null, error: estado.escrita.error });
      }
      return Promise.resolve(estado.leitura);
    },
  },
}));

import { MfaDaPlataformaCard } from "../MfaDaPlataformaCard";

function renderCard() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>
        <MfaDaPlataformaCard />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

describe("MfaDaPlataformaCard — politica global de segundo fator ganha tela", () => {
  beforeEach(() => {
    estado.chamadas.length = 0;
    estado.leitura = { data: { enforced: false, is_admin: true }, error: null };
    estado.escrita = { error: null };
    toastSpy.success.mockClear();
    toastSpy.error.mockClear();
  });

  it("mostra o estado que veio do banco", async () => {
    estado.leitura = { data: { enforced: true, is_admin: true }, error: null };

    renderCard();

    expect(await screen.findByText("Exigido")).toBeInTheDocument();
    expect(estado.chamadas[0].nome).toBe("admin_mfa_policy");
  });

  it("ligar pede confirmacao e so entao grava", async () => {
    renderCard();

    expect(await screen.findByText("Desligado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch"));

    expect(
      await screen.findByText(
        "Exigir segundo fator de todos os administradores?",
      ),
    ).toBeInTheDocument();
    expect(
      estado.chamadas.some((c) => c.nome === "set_require_admin_mfa_flag"),
    ).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Exigir" }));

    await waitFor(() => {
      expect(estado.chamadas).toContainEqual({
        nome: "set_require_admin_mfa_flag",
        args: { _enabled: true },
      });
    });
    expect(toastSpy.success).toHaveBeenCalled();
  });

  it("recusa do banco aparece com a mensagem recebida", async () => {
    estado.escrita = {
      error: {
        message:
          "apenas administrador da plataforma pode mudar a politica de MFA",
      },
    };

    renderCard();
    expect(await screen.findByText("Desligado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(await screen.findByRole("button", { name: "Exigir" }));

    await waitFor(() => {
      expect(toastSpy.error).toHaveBeenCalledWith(
        "Não foi possível alterar a política: apenas administrador da plataforma pode mudar a politica de MFA",
      );
    });
  });

  it("falha de leitura aparece como erro, com botao de tentar de novo", async () => {
    estado.leitura = {
      data: null,
      error: { message: "permission denied for function admin_mfa_policy" },
    };

    renderCard();

    // E047: o erro técnico do banco não chega cru à tela; o DataError traduz.
    expect(
      await screen.findByText("Seu perfil não tem permissão para esta ação."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/permission denied for function/),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});

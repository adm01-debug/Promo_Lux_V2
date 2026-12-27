import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A pagina publica da pesquisa tratava QUALQUER falha da RPC como token morto:
 * `fetchSurveyByToken` devolvia `null` tanto para "token nao existe" quanto
 * para rede caida ou 500, e a tela dizia "Link invalido ou expirado". O cliente
 * externo fechava a pagina achando que o link tinha morrido e a resposta de
 * satisfacao se perdia. Alem disso o erro cru do banco era impresso na tela,
 * vazando nome de tabela e coluna.
 *
 * Estes testes travam a separacao: falha tecnica -> mensagem propria com
 * "Tentar de novo"; token invalido de verdade -> "Link invalido ou expirado".
 */
const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (...args: unknown[]) => rpcMock(...args) },
}));

const PESQUISA = {
  name: "Pesquisa de satisfação",
  kind: "nps" as const,
  question: "O quanto você recomendaria a Promo Lux?",
  scale_max: 10,
  answered: false,
  score: null,
  comment: null,
};

const ERRO_CRU = 'relation "public.satisfaction_responses" does not exist';

const renderizar = async () => {
  const { default: SurveyResponse } = await import("../SurveyResponse");
  return render(
    <MemoryRouter initialEntries={["/survey/token-valido"]}>
      <Routes>
        <Route path="/survey/:token" element={<SurveyResponse />} />
      </Routes>
    </MemoryRouter>,
  );
};

describe("SurveyResponse — falha tecnica x token invalido", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("falha de rede nao vira link invalido e oferece nova tentativa", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: "TypeError: Failed to fetch" },
    });
    await renderizar();

    expect(
      await screen.findByText("Não foi possível abrir a pesquisa"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Link inválido ou expirado"),
    ).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain("Failed to fetch");
  });

  it("erro do banco nao imprime o texto cru na tela do cliente", async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: ERRO_CRU } });
    await renderizar();

    expect(
      await screen.findByText("Não foi possível abrir a pesquisa"),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("satisfaction_responses");
  });

  it("nova tentativa recarrega e mostra a pesquisa quando o banco volta", async () => {
    rpcMock
      .mockResolvedValueOnce({
        data: null,
        error: { message: "TypeError: Failed to fetch" },
      })
      .mockResolvedValueOnce({ data: PESQUISA, error: null });
    await renderizar();

    await screen.findByText("Não foi possível abrir a pesquisa");
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText(PESQUISA.question)).toBeInTheDocument();
  });

  it("token invalido de verdade continua dizendo que o link expirou", async () => {
    rpcMock.mockResolvedValue({ data: null, error: null });
    await renderizar();

    expect(
      await screen.findByText("Link inválido ou expirado"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Não foi possível abrir a pesquisa"),
    ).not.toBeInTheDocument();
  });

  it("falha no envio mostra texto generico, nao a mensagem do banco", async () => {
    rpcMock.mockImplementation((fn: string) =>
      fn === "get_survey_by_token"
        ? Promise.resolve({ data: PESQUISA, error: null })
        : Promise.resolve({ data: null, error: { message: ERRO_CRU } }),
    );
    await renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "9" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar resposta" }));

    await waitFor(() =>
      expect(
        screen.getByText(
          "Não foi possível enviar sua resposta agora. Tente de novo em instantes.",
        ),
      ).toBeInTheDocument(),
    );
    expect(document.body.textContent).not.toContain("satisfaction_responses");
  });

  it("token morto no envio nao manda o cliente tentar de novo", async () => {
    // A RPC de envio levanta token_expirado (ERRCODE 22023). Repetir nao muda o
    // resultado e cada tentativa gasta 1 das 30 do token: a tela tem que dizer
    // que o link acabou, nao "tente de novo em instantes".
    rpcMock.mockImplementation((fn: string) =>
      fn === "get_survey_by_token"
        ? Promise.resolve({ data: PESQUISA, error: null })
        : Promise.resolve({ data: null, error: { message: "token_expirado" } }),
    );
    await renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "9" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar resposta" }));

    await waitFor(() =>
      expect(screen.getByText("Link inválido ou expirado")).toBeInTheDocument(),
    );
    expect(document.body.textContent).not.toContain(
      "Tente de novo em instantes",
    );
  });

  it("nota fora da escala e erro do formulario, nao falha tecnica", async () => {
    rpcMock.mockImplementation((fn: string) =>
      fn === "get_survey_by_token"
        ? Promise.resolve({ data: PESQUISA, error: null })
        : Promise.resolve({
            data: null,
            error: { message: "nota_fora_da_escala" },
          }),
    );
    await renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "9" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar resposta" }));

    await waitFor(() =>
      expect(
        screen.getByText("Escolha uma nota da escala antes de enviar."),
      ).toBeInTheDocument(),
    );
  });

  it("a tela de falha tecnica nao promete que o link continua valido", async () => {
    // Em falha tecnica a RPC nao respondeu: nada se sabe sobre o token, entao a
    // pagina nao pode garantir ao cliente que o link esta bom.
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: "Failed to fetch" },
    });
    await renderizar();

    expect(
      await screen.findByText("Não foi possível abrir a pesquisa"),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("continua válido");
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { VerificacaoAntirrobo } from "../VerificacaoAntirrobo";
import type { TurnstileOptions } from "@/lib/turnstile";

const render_ = vi.fn();
const reset = vi.fn();
const remove = vi.fn();

describe("VerificacaoAntirrobo", () => {
  beforeEach(() => {
    render_.mockReset().mockReturnValue("w1");
    reset.mockReset();
    remove.mockReset();
    window.turnstile = { render: render_, reset, remove };
  });
  afterEach(() => {
    delete window.turnstile;
    document.head.querySelectorAll("script").forEach((s) => s.remove());
  });

  const opcoes = () => render_.mock.calls[0][1] as TurnstileOptions;

  it("entrega o comprovante, limpa quando vence, renova e desmonta", async () => {
    const onToken = vi.fn();
    const tela = render(<VerificacaoAntirrobo siteKey="k" rodada={0} onToken={onToken} />);
    await waitFor(() => expect(render_).toHaveBeenCalledTimes(1));
    expect(opcoes().sitekey).toBe("k");

    act(() => opcoes().callback("tk"));
    expect(onToken).toHaveBeenLastCalledWith("tk");
    act(() => opcoes()["expired-callback"]());
    expect(onToken).toHaveBeenLastCalledWith(null);

    expect(reset).not.toHaveBeenCalled();
    tela.rerender(<VerificacaoAntirrobo siteKey="k" rodada={1} onToken={onToken} />);
    expect(reset).toHaveBeenCalledWith("w1");
    tela.unmount();
    expect(remove).toHaveBeenCalledWith("w1");
  });

  it("avisa quando a verificação dá erro", async () => {
    render(<VerificacaoAntirrobo siteKey="k" rodada={0} onToken={vi.fn()} />);
    await waitFor(() => expect(render_).toHaveBeenCalled());
    act(() => void opcoes()["error-callback"]());
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível");
  });

  it("avisa quando o script é bloqueado", async () => {
    delete window.turnstile;
    render(<VerificacaoAntirrobo siteKey="k" rodada={0} onToken={vi.fn()} />);
    const script = document.head.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]');
    expect(script).not.toBeNull();
    act(() => void script!.dispatchEvent(new Event("error")));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});

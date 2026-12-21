import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppBreadcrumbs } from "@/components/lux/AppBreadcrumbs";

const crumb = [{ label: "Dashboard", view: "dashboard" as const }, { label: "Empresas" }];

function renderBc(extra: Record<string, unknown> = {}) {
  return render(
    <AppBreadcrumbs
      breadcrumbs={crumb}
      canGoBack={false}
      onGoBack={() => {}}
      onNavigate={() => {}}
      currentLabel="Empresas"
      {...extra}
    />
  );
}

describe("AppBreadcrumbs - avançar (F30)", () => {
  it("sem histórico para frente não mostra o botão Avançar", () => {
    renderBc({ canGoBack: true });
    expect(screen.queryByRole("button", { name: /Avançar para próxima tela/ })).toBeNull();
  });

  it("com histórico para frente mostra o botão e dispara onGoForward", () => {
    const onGoForward = vi.fn();
    renderBc({ canGoForward: true, onGoForward });
    const botao = screen.getByRole("button", { name: /Avançar para próxima tela/ });
    fireEvent.click(botao);
    expect(onGoForward).toHaveBeenCalledTimes(1);
  });

  it("Alt+ArrowRight dispara onGoForward quando há histórico para frente", () => {
    const onGoForward = vi.fn();
    renderBc({ canGoForward: true, onGoForward });
    fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight", altKey: true });
    expect(onGoForward).toHaveBeenCalledTimes(1);
  });

  it("Alt+ArrowRight não navega sem histórico para frente", () => {
    const onGoForward = vi.fn();
    renderBc({ onGoForward });
    fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight", altKey: true });
    expect(onGoForward).not.toHaveBeenCalled();
  });

  it("Alt+ArrowRight é ignorado enquanto o usuário digita em um campo", () => {
    const onGoForward = vi.fn();
    renderBc({ canGoForward: true, onGoForward });
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(input, { key: "ArrowRight", code: "ArrowRight", altKey: true });
    expect(onGoForward).not.toHaveBeenCalled();
    input.remove();
  });
});

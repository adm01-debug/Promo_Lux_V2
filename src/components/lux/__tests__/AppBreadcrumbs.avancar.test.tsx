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

describe("AppBreadcrumbs - avanÃ§ar (F30)", () => {
  it("sem histÃ³rico para frente nÃ£o mostra o botÃ£o AvanÃ§ar", () => {
    renderBc({ canGoBack: true });
    expect(screen.queryByRole("button", { name: /Avançar para próxima tela/ })).toBeNull();
  });

  it("com histÃ³rico para frente mostra o botÃ£o e dispara onGoForward", () => {
    const onGoForward = vi.fn();
    renderBc({ canGoForward: true, onGoForward });
    const botao = screen.getByRole("button", { name: /Avançar para próxima tela/ });
    fireEvent.click(botao);
    expect(onGoForward).toHaveBeenCalledTimes(1);
  });
});

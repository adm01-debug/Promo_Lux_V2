import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { GoogleTab } from "@/components/lux/company-detail/tabs/GoogleTab";
import { GmapsScraperView } from "@/components/lux/GmapsScraperView";
import { ConfirmProvider } from "@/hooks/useConfirm";
import { limparAcaoDeAtalho } from "@/lib/acaoDeAtalho";

const permissao = vi.hoisted(() => ({ pode: true }));
const criar = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ can: () => permissao.pode }),
  useCan: () => permissao.pode,
}));
vi.mock("@/hooks/useCompanyReviews", () => ({
  useCompanyReviews: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCompanyReviewMutations: () => ({ criar: {}, atualizar: {}, excluir: {} }),
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/integrations/supabase/client", () => {
  // Qualquer consulta responde vazio: só a navegação interessa aqui.
  const vazio: unknown = new Proxy(() => {}, {
    get: (_, prop) =>
      prop === "then"
        ? (ok: (r: unknown) => unknown) => ok({ data: [], error: null })
        : () => vazio,
  });
  return { supabase: { from: () => vazio, rpc: () => vazio } };
});
vi.mock("@/lib/api/gmaps", () => ({
  gmapsApi: {
    listJobs: async () => ({ jobs: [], api_online: true }),
    createJob: criar,
  },
}));

const montar = (el: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ConfirmProvider>
        <MemoryRouter>{el}</MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  );
const aba = (
  <GoogleTab
    gmbData={null}
    companyId="c1"
    companyName="Acme, Ltda"
    companyLocation="Rua A, 10, Curitiba"
  />
);
const botao = () =>
  screen.queryByRole("button", { name: /buscar avaliações/i });

describe("GoogleTab: buscar avaliações no Google Maps", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    permissao.pode = true;
    criar.mockClear();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    limparAcaoDeAtalho();
    window.history.replaceState({}, "", "/");
  });

  it("abre a raspagem preenchida com a empresa, sem disparar a busca", async () => {
    const navegou = vi.fn();
    window.addEventListener("popstate", navegou);
    const { unmount } = montar(aba);
    fireEvent.click(botao()!);
    expect(navegou).toHaveBeenCalled();
    expect(window.location.search).toBe("?view=gmaps");
    window.removeEventListener("popstate", navegou);
    unmount();

    montar(<GmapsScraperView />);
    expect(
      await screen.findByDisplayValue("Avaliações de Acme, Ltda"),
    ).toBeInTheDocument();
    // Uma palavra-chave só: vírgula na tela de raspagem separaria em várias.
    expect(
      screen.getByDisplayValue("Acme Ltda Rua A 10 Curitiba"),
    ).toBeInTheDocument();
    const linha = screen.getByText("Reviews individuais").closest("div.flex")!;
    expect(linha.querySelector('[role="switch"]')).toBeChecked();
    expect(criar).not.toHaveBeenCalled();
  });

  it("quem não pode criar raspagem não vê o botão", () => {
    permissao.pode = false;
    montar(aba);
    expect(botao()).toBeNull();
  });
});

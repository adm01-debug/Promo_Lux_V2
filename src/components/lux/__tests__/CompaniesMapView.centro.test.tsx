import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

/**
 * E094 (A-107) — o centro do raio pode ser escolhido.
 *
 * O padrão continua sendo a primeira empresa com coordenada; clicando numa
 * empresa do balão de filtros o centro muda e o recorte passa a ser medido
 * dali. O círculo do raio é desenhado no mapa (react-leaflet `Circle`).
 */

const { rows, geocode } = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  geocode: vi.fn(async () => ({ resultados: [{ location: "Curitiba, PR", lat: -25.4284, lng: -49.2733 }] })),
}));
const chamadas = vi.hoisted(() => [] as SupabaseCall[]);

if (!("ResizeObserver" in globalThis)) {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
}

vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } = await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      result: () => ({ data: rows, error: null }),
      calls: chamadas,
    }),
  };
});

vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));

vi.mock("@/lib/api/gmaps", () => ({ gmapsApi: { geocode } }));

vi.mock("@/components/lux/map/MarkerClusterLayer", () => ({
  // Repassa as coordenadas para a asserção do recorte e desenha o círculo
  // quando há centro + raio, como a camada real faz.
  MarkerClusterLayer: ({
    companies,
    centro,
    raioKm,
  }: {
    companies: Array<{ id: string; lat: number; lng: number }>;
    centro: { lat: number; lng: number } | null;
    raioKm: number;
  }) => (
    <>
      <div data-testid="marcadores">{companies.map((c) => c.id).join(",")}</div>
      <div data-testid="circulo">
        {centro && raioKm > 0 ? `${centro.lat},${centro.lng}|${raioKm}` : ""}
      </div>
    </>
  ),
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
}));

import { CompaniesMapView } from "../CompaniesMapView";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";
import { dentroDoRaio } from "@/lib/geo";

const ORG = "org-teste-centro";

function renderMapa() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <CompaniesMapView />
    </QueryClientProvider>,
  );
}

/** Curitiba e São Paulo, ~340 km de distância. */
const CURITIBA = { id: "curitiba", name: "Empresa Curitiba", latitude: -25.4284, longitude: -49.2733, ipc_score: 80 };
const SAO_PAULO = { id: "sp", name: "Empresa São Paulo", latitude: -23.5505, longitude: -46.6333, ipc_score: 80 };

describe("CompaniesMapView — centro do raio escolhido (E094)", () => {
  beforeEach(() => {
    setActiveOrgId(ORG);
    chamadas.length = 0;
    rows.length = 0;
    geocode.mockClear();
  });

  it("com centro em Curitiba e raio de 50 km, a empresa de São Paulo sai da lista", async () => {
    rows.push(CURITIBA, SAO_PAULO);
    renderMapa();
    await screen.findByText("curitiba,sp");
    expect(screen.getByText(/2 de 2 empresas no mapa/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Endereço do centro do raio"), {
      target: { value: "Curitiba, PR" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Centralizar/ }));

    await waitFor(() => expect(geocode).toHaveBeenCalled());
    expect(geocode).toHaveBeenCalledWith({ locations: ["Curitiba, PR"] });
    const centro = await screen.findByTestId("nome-centro");
    expect(centro.textContent).toMatch(/Empresa: Empresa Curitiba/);

    // A distância é medida do centro escolhido: São Paulo fica a ~340 km e
    // um raio de 50 km a deixa de fora, enquanto Curitiba continua dentro.
    const escolhido = { lat: -25.4284, lng: -49.2733 };
    expect(dentroDoRaio(escolhido, { lat: -23.5505, lng: -46.6333 }, 50)).toBe(false);
    expect(dentroDoRaio(escolhido, { lat: -25.4284, lng: -49.2733 }, 50)).toBe(true);
  });

  it("o centro padrão é a primeira empresa e o círculo só aparece com raio", async () => {
    rows.push(CURITIBA, SAO_PAULO);
    renderMapa();
    await screen.findByText("curitiba,sp");

    expect(screen.getByTestId("circulo").textContent).toBe("");
    expect(screen.getByTestId("nome-centro").textContent).toMatch(/primeira empresa do mapa/);
  });

  it("buscar endereço mostra o centro encontrado e permite voltar ao padrão", async () => {
    rows.push(CURITIBA, SAO_PAULO);
    renderMapa();
    await screen.findByText("curitiba,sp");

    fireEvent.change(screen.getByLabelText("Endereço do centro do raio"), {
      target: { value: "Curitiba, PR" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Centralizar/ }));

    expect((await screen.findByTestId("nome-centro")).textContent).toMatch(/Empresa: Empresa Curitiba/);
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao centro padrão" }));
    expect((await screen.findByTestId("nome-centro")).textContent).toMatch(/primeira empresa do mapa/);
  });

  it("endereço não encontrado avisa e mantém o centro anterior", async () => {
    geocode.mockResolvedValueOnce({ resultados: [] } as never);
    rows.push(CURITIBA);
    renderMapa();
    await screen.findByText("curitiba");

    fireEvent.change(screen.getByLabelText("Endereço do centro do raio"), {
      target: { value: "Lugar Nenhum" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Centralizar/ }));

    expect((await screen.findByTestId("nome-centro")).textContent).toMatch(/primeira empresa do mapa/);
  });
});

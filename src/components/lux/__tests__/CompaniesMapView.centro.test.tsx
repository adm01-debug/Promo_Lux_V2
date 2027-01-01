import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// E094 (A-107): o raio é medido do centro que a pessoa escolheu.

const { rows, geocode, toast } = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  geocode: vi.fn(),
  toast: vi.fn(),
}));

if (!("ResizeObserver" in globalThis)) {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
}

Element.prototype.scrollIntoView ??= () => {};

vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } =
    await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      result: () => ({ data: rows, error: null }),
      calls: [],
    }),
  };
});
vi.mock("@/hooks/use-toast", () => ({
  toast,
  useToast: () => ({ toast, dismiss: vi.fn(), toasts: [] }),
}));
vi.mock("@/lib/api/gmaps", () => ({ gmapsApi: { geocode } }));
vi.mock("@/components/lux/map/MarkerClusterLayer", () => ({
  MarkerClusterLayer: ({ companies }: { companies: Array<{ id: string }> }) => (
    <div data-testid="marcadores">{companies.map((c) => c.id).join(",")}</div>
  ),
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TileLayer: () => null,
  Circle: ({
    center,
    radius,
  }: {
    center: { lat: number } | [number, number];
    radius: number;
  }) => (
    <div data-testid="circulo">{`${Array.isArray(center) ? center[0] : center.lat}|${radius}`}</div>
  ),
  useMap: () => ({ getContainer: () => document.createElement("div") }),
  useMapEvents: () => null,
}));

import { CompaniesMapView } from "../CompaniesMapView";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";

/** São Paulo e Curitiba ficam a cerca de 340 km uma da outra. */
const SAO_PAULO = {
  id: "sp",
  name: "Empresa SP",
  latitude: -23.5505,
  longitude: -46.6333,
  ipc_score: 80,
};
const CURITIBA = {
  id: "curitiba",
  name: "Empresa Curitiba",
  latitude: -25.4284,
  longitude: -49.2733,
  ipc_score: 80,
};

const abrir = async () => {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <CompaniesMapView />
    </QueryClientProvider>,
  );
  await screen.findByText("sp,curitiba");
  if (!screen.queryByLabelText("Endereço do centro do raio"))
    fireEvent.click(screen.getByRole("button", { name: /Filtros/ }));
};
const buscar = (endereco: string) => {
  const campo = screen.getByLabelText("Endereço do centro do raio");
  fireEvent.change(campo, { target: { value: endereco } });
  fireEvent.keyDown(campo, { key: "Enter" });
};
const ligarRaio = async () => {
  const seletores = screen.getAllByRole("combobox");
  fireEvent.keyDown(seletores[seletores.length - 1], { key: "Enter" });
  fireEvent.keyDown(await screen.findByRole("option", { name: "50 km" }), {
    key: "Enter",
  });
};

describe("CompaniesMapView: centro do raio escolhido (E094)", () => {
  beforeEach(() => {
    setActiveOrgId("org-teste-centro");
    rows.splice(0, rows.length, SAO_PAULO, CURITIBA);
    toast.mockClear();
    geocode.mockReset();
    geocode.mockResolvedValue({
      resultados: [{ location: "Curitiba", lat: -25.4284, lng: -49.2733 }],
    });
  });

  it("sem escolha, mede da primeira empresa do mapa", async () => {
    await abrir();
    expect(screen.getByText(/Centro automático/)).toBeInTheDocument();
    await ligarRaio();
    expect(await screen.findByText("sp")).toBeInTheDocument();
  });

  it("com o endereço buscado, mede dele e volta ao automático", async () => {
    await abrir();
    buscar("Curitiba, PR");
    expect(
      await screen.findByText("Curitiba, PR", { selector: "strong" }),
    ).toBeInTheDocument();
    expect(geocode).toHaveBeenCalledWith({ locations: ["Curitiba, PR"] });

    await ligarRaio();
    expect(await screen.findByText("curitiba")).toBeInTheDocument();
    expect(screen.getAllByTestId("circulo")[0].textContent).toBe(
      "-25.4284|50000",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Voltar ao centro automático" }),
    );
    expect(await screen.findByText("sp")).toBeInTheDocument();
  });

  it("endereço não encontrado avisa e mantém o centro", async () => {
    geocode.mockResolvedValueOnce({ resultados: [] });
    await abrir();
    buscar("Lugar Nenhum");
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: "destructive" }),
      ),
    );
    expect(screen.getByText(/Centro automático/)).toBeInTheDocument();
  });
});

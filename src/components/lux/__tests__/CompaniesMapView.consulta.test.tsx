import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const { rows } = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
}));
const chamadas = vi.hoisted(() => [] as SupabaseCall[]);

// O leaflet/Radix consultam ResizeObserver, que o jsdom nao implementa.
if (!("ResizeObserver" in globalThis)) {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
}

vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } =
    await import("@/test/mockSupabaseClient");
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
  Circle: () => null,
  useMap: () => ({ getContainer: () => document.createElement("div") }),
  useMapEvents: () => null,
}));

import { CompaniesMapView } from "../CompaniesMapView";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";

const ORG = "org-teste-mapa";

function renderMapa() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <CompaniesMapView />
    </QueryClientProvider>,
  );
}

function chamadaDe(metodo: string) {
  return chamadas.find((c) => c.table === "companies" && c.method === metodo);
}

describe("CompaniesMapView (etapa 236)", () => {
  beforeEach(() => {
    setActiveOrgId(ORG);
    chamadas.length = 0;
    rows.length = 0;
  });

  it("nao traz raw_data e aplica teto na consulta", async () => {
    rows.push({
      id: "a",
      name: "Alfa",
      latitude: -23.5,
      longitude: -46.6,
      ipc_score: 90,
    });

    renderMapa();
    await screen.findByTestId("marcadores");

    const colunas = String(chamadaDe("select")?.args[0] ?? "");
    expect(colunas).not.toContain("raw_data");
    expect(chamadaDe("limit")?.args[0]).toBe(2000);
  });

  it("usa latitude/longitude da raspagem como coordenada", async () => {
    // A raspagem grava latitude/longitude; lat/lng fica nulo.
    rows.push({
      id: "colhida",
      name: "Colhida",
      latitude: -23.5,
      longitude: -46.6,
      ipc_score: 90,
    });

    renderMapa();

    expect((await screen.findByTestId("marcadores")).textContent).toBe(
      "colhida",
    );
  });

  it("mantem no mapa a empresa que so tem lat/lng", async () => {
    rows.push({
      id: "geocodificada",
      name: "Geo",
      lat: -22.9,
      lng: -43.2,
      ipc_score: 80,
    });

    renderMapa();

    expect((await screen.findByTestId("marcadores")).textContent).toBe(
      "geocodificada",
    );
  });

  it("deixa fora a empresa sem coordenada nenhuma", async () => {
    rows.push({
      id: "sem-coord",
      name: "Sem Coordenada",
      location: "",
      ipc_score: 50,
    });

    renderMapa();
    await screen.findByText(/0 de 1 empresas no mapa/);

    expect(screen.getByTestId("marcadores").textContent).toBe("");
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const { rows, geocodeMock } = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  geocodeMock: vi.fn(),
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
  const { createSupabaseClientMock } =
    await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      result: () => ({ data: rows, error: null }),
      calls: chamadas,
    }),
  };
});

const toastSpy = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-toast", () => ({
  toast: toastSpy,
  useToast: () => ({ toast: toastSpy, dismiss: vi.fn(), toasts: [] }),
}));

vi.mock("@/lib/api/gmaps", () => ({
  gmapsApi: { geocode: geocodeMock },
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

describe("A-119 — mapa não sobrescreve empresa alterada por outra pessoa", () => {
  beforeEach(() => {
    setActiveOrgId(ORG);
    chamadas.length = 0;
    rows.length = 0;
    geocodeMock.mockReset();
    toastSpy.mockClear();
  });

  it("envia ao geocoder do servidor só as empresas sem coordenada, sem gravar no cliente", async () => {
    geocodeMock.mockResolvedValue({ resultados: [], gravadas: 1, conflitos: 0 });
    rows.push(
      {
        id: "sem-coord",
        name: "Sem Coordenada",
        location: "Sao Paulo, SP",
        ipc_score: 50,
        version: 7,
      },
      {
        id: "com-coord",
        name: "Com Coordenada",
        location: "Rio de Janeiro, RJ",
        lat: -22.9,
        lng: -43.2,
        ipc_score: 90,
        version: 3,
      },
    );

    renderMapa();
    await screen.findByTestId("marcadores");

    await waitFor(
      () => {
        expect(geocodeMock).toHaveBeenCalledWith({ company_ids: ["sem-coord"] });
      },
      { timeout: 4000 },
    );
    // A-119: na main a gravacao passou para o gmaps-proxy (com filtro de version);
    // o navegador nao faz update direto em companies.
    expect(
      chamadas.some((c) => c.table === "companies" && c.method === "update"),
    ).toBe(false);
    await waitFor(
      () => {
        expect(toastSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "1 empresas geocodificadas com sucesso",
          }),
        );
      },
      { timeout: 4000 },
    );
  });

  it("gravacao que casa zero linhas e contada como conflito e avisada", async () => {
    geocodeMock.mockResolvedValueOnce({ resultados: [], gravadas: 0, conflitos: 1 });
    // Segunda chamada (se houver) fica pendente: o componente nao deve entrar em laco.
    geocodeMock.mockReturnValue(new Promise(() => {}));
    rows.push({
      id: "sem-coord",
      name: "Sem Coordenada",
      location: "Sao Paulo, SP",
      ipc_score: 50,
      version: 7,
    });

    renderMapa();
    await screen.findByTestId("marcadores");

    await waitFor(
      () => {
        expect(toastSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Nenhuma coordenada gravada",
            description:
              "1 alterada(s) por outra pessoa \u2014 nada foi sobrescrito.",
          }),
        );
      },
      { timeout: 4000 },
    );
    expect(geocodeMock).toHaveBeenCalledTimes(1);
  });
});
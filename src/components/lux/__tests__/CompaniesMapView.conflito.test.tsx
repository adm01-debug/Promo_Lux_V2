import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const { rows, estado } = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  /** Linhas que a gravação de coordenadas devolve (vazio = conflito de versão). */
  estado: { gravacao: [{ id: "a" }] as Array<Record<string, unknown>> },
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
      // Depois do primeiro `update`, o resultado aguardado é o da gravação.
      result: () =>
        chamadas.some((c) => c.table === "companies" && c.method === "update")
          ? { data: estado.gravacao, error: null }
          : { data: rows, error: null },
      calls: chamadas,
    }),
  };
});

const toastSpy = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-toast", () => ({
  toast: toastSpy,
  useToast: () => ({ toast: toastSpy, dismiss: vi.fn(), toasts: [] }),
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
}));

vi.mock("@/components/lux/map/MapMarkerIcons", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("@/components/lux/map/MapMarkerIcons")
    >();
  return {
    ...real,
    geocodeLocation: vi.fn(async () => ({ lat: -23.5, lng: -46.6 })),
  };
});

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
    estado.gravacao = [{ id: "sem-coord" }];
    toastSpy.mockClear();
  });

  it("a consulta traz version e a gravação de coordenada filtra por ela", async () => {
    rows.push({
      id: "sem-coord",
      name: "Sem Coordenada",
      location: "São Paulo, SP",
      ipc_score: 50,
      version: 7,
    });

    renderMapa();
    await screen.findByTestId("marcadores");

    await waitFor(
      () => {
        expect(
          chamadas.some(
            (c) => c.table === "companies" && c.method === "update",
          ),
        ).toBe(true);
      },
      { timeout: 4000 },
    );

    const colunas = String(
      chamadas.find((c) => c.method === "select")?.args[0] ?? "",
    );
    expect(colunas).toContain("version");

    const gravacao = chamadas.find((c) => c.method === "update")
      ?.args[0] as Record<string, unknown>;
    expect(gravacao).toMatchObject({ lat: -23.5, lng: -46.6, version: 7 });
    expect(
      chamadas.some(
        (c) => c.method === "eq" && c.args[0] === "version" && c.args[1] === 7,
      ),
    ).toBe(true);
  });

  it("gravação que casa zero linhas é contada como conflito e avisada", async () => {
    rows.push({
      id: "sem-coord",
      name: "Sem Coordenada",
      location: "São Paulo, SP",
      ipc_score: 50,
      version: 7,
    });
    estado.gravacao = [];

    renderMapa();
    await screen.findByTestId("marcadores");

    await waitFor(
      () => {
        expect(toastSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Nenhuma coordenada gravada",
            description:
              "1 alterada(s) por outra pessoa — nada foi sobrescrito.",
          }),
        );
      },
      { timeout: 4000 },
    );
  });
});

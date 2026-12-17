import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// --- Mocks de hooks (isolam o componente da rede/estado global) -------------
let historyRows: Array<{
  id: string;
  triggered_at: string;
  service_name: string;
  state: string;
  failure_count: number;
  reason: string;
  admins_notified: number;
}> = [];

vi.mock("@/hooks/useOrganizations", () => ({
  useActiveOrganization: () => ({ activeOrg: { role: "admin" } }),
}));

// `useSyncedState` compara por referencia: o mock precisa devolver sempre o
// mesmo objeto, senao o componente entra em laco de re-render.
const estavel = vi.hoisted(() => ({
  settings: {
    enabled: true,
    alert_on_open: true,
    failure_count_threshold: 3,
    cooldown_minutes: 30,
  },
  refetch: vi.fn(),
  mutate: vi.fn(),
}));

vi.mock("@/hooks/useCircuitBreakerAlerts", () => ({
  CB_ALERT_DEFAULTS: {
    enabled: true,
    alert_on_open: true,
    failure_count_threshold: 3,
    cooldown_minutes: 30,
  },
  useCircuitBreakerAlertSettings: () => ({
    data: estavel.settings,
    isLoading: false,
    isError: false,
    error: null,
    refetch: estavel.refetch,
  }),
  useSaveCircuitBreakerAlertSettings: () => ({ mutate: estavel.mutate, isPending: false }),
  useCircuitBreakerAlertHistory: () => ({ data: historyRows }),
}));

import { CircuitBreakerAlertSettingsCard } from "../CircuitBreakerAlertSettingsCard";

const disparo = (admins_notified: number) => ({
  id: `h-${admins_notified}`,
  triggered_at: "2026-12-17T10:00:00.000Z",
  service_name: "lusha",
  state: "open",
  failure_count: 9,
  reason: "opened",
  admins_notified,
});

describe("CircuitBreakerAlertSettingsCard — histórico de disparos", () => {
  it("avisa quando o alerta não chegou a nenhum administrador (A-032)", () => {
    historyRows = [disparo(0)];
    render(<CircuitBreakerAlertSettingsCard />);
    expect(screen.getByText(/Ninguém recebeu este aviso/)).toBeInTheDocument();
  });

  it("não alarma quando o alerta chegou a alguém", () => {
    historyRows = [disparo(2)];
    render(<CircuitBreakerAlertSettingsCard />);
    expect(screen.getByText(/2 admin\(s\) notificado\(s\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Ninguém recebeu este aviso/)).toBeNull();
  });
});

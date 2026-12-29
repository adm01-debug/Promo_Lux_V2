import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { useMemo, useState } from "react";

const useWarmupStateInjetado = vi.fn();

vi.mock("@/hooks/useWarmupProfile", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("@/hooks/useWarmupProfile")>();
  return {
    ...real,
    useWarmupProfile: () => {
      const [perfil] = useState(() => ({
        data: {
          id: "p1",
          organization_id: "o1",
          start_per_day: 30,
          daily_increment: 10,
          max_per_day: 200,
          ramp_days: 14,
          allowed_weekdays: [1, 2, 3, 4, 5],
          send_window_start: 9,
          send_window_end: 18,
          enabled: true,
        },
        isLoading: false,
        save: { mutate: vi.fn(), isPending: false },
        remove: { mutate: vi.fn(), isPending: false },
      }));
      return perfil;
    },
    useWarmupState: () => {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      const estado = useMemo(() => useWarmupStateInjetado(), []);
      return estado;
    },
  };
});

vi.mock("@/hooks/useConfirmarAcao", () => ({
  useConfirmarAcao: () => async (_c: unknown, acao: () => void) => acao(),
}));

import { WarmupPanel } from "@/components/lux/settings/WarmupPanel";

describe("WarmupPanel ? ritmo por campanha (O23)", () => {
  beforeEach(() => useWarmupStateInjetado.mockReset());

  it("mostra dia e envios de cada campanha usando o teto da rampa", () => {
    useWarmupStateInjetado.mockReturnValue({
      data: [
        {
          campaign_id: "c1",
          campaign_name: "Outbound Q1",
          current_day: 3,
          emails_sent_today: 12,
        },
      ],
    });
    render(<WarmupPanel />);
    // rampa: 30 + (3-1)*10 = 50
    expect(screen.getByText(/Outbound Q1/)).toBeTruthy();
    expect(screen.getByText(/Dia 3/)).toBeTruthy();
    expect(screen.getByText(/12 de 50 hoje/)).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "24",
    );
  });

  it("n?o renderiza a se??o quando n?o h? estado de campanha", () => {
    useWarmupStateInjetado.mockReturnValue({ data: [] });
    render(<WarmupPanel />);
    expect(screen.queryAllByRole("progressbar")).toHaveLength(0);
  });
});
vi.mock("@/hooks/useSyncedState", () => ({
  useSyncedState: <T,>(inicial: T) => {
    const [valor] = useState(inicial);
    return [valor, () => {}] as const;
  },
}));

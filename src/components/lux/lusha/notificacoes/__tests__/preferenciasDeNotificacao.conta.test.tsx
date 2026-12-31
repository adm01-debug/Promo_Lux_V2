import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_LUSHA_NOTIF_PREFS as DEFAULT_NOTIF_PREFS } from "@/hooks/useLushaNotifPrefs";
import { useNotificacoesDeBusca } from "../preferenciasDeNotificacao";

const NOTIF_PREFS_KEY = "lusha-dm:notif-prefs:v1";
const NOTIF_PREFS_CHAVE_CONTA = "lusha_dm";

// E051: a preferência do Oráculo tem de acompanhar a conta, não o navegador.
const banco = vi.hoisted(() => ({
  prefs: {} as Record<string, unknown> | null,
  gravacoes: [] as Record<string, unknown>[],
}));

vi.mock("@/integrations/supabase/client", () => {
  const encadeavel = (valor: unknown) => {
    const p: Record<string, unknown> = {};
    p.eq = () => p;
    p.single = () => Promise.resolve({ data: valor, error: null });
    p.select = () => p;
    p.then = (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) =>
      Promise.resolve({ data: [{ id: "u1" }], error: null }).then(ok, no);
    return p;
  };
  return {
    supabase: {
      auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
      from: () => ({
        select: () => encadeavel({ notification_prefs: banco.prefs }),
        update: (valores: { notification_prefs: Record<string, unknown> }) => {
          banco.gravacoes.push(valores.notification_prefs);
          banco.prefs = valores.notification_prefs;
          return encadeavel(null);
        },
      }),
    },
  };
});
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn() }),
}));

const envolver =
  (qc: QueryClient) =>
  ({ children }: { children: ReactNode }) =>
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>;

describe("preferências do Oráculo na conta (E051)", () => {
  beforeEach(() => {
    localStorage.clear();
    banco.prefs = null;
    banco.gravacoes = [];
  });

  it("migra o valor que estava só no navegador para a conta", async () => {
    const antigo = { ...DEFAULT_NOTIF_PREFS, notifyOnCancel: false, thresholdMs: 90000 };
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify({ ...antigo, notifyOnFailure: false }));

    renderHook(() => useNotificacoesDeBusca(), { wrapper: envolver(new QueryClient()) });

    await waitFor(() => expect(banco.gravacoes.length).toBeGreaterThan(0));
    expect(banco.prefs?.[NOTIF_PREFS_CHAVE_CONTA]).toMatchObject({
      notifyOnCancel: false,
      notifyOnFailure: false,
      thresholdMs: 90000,
    });
  });

  it("lê da conta sem sobrescrever o que outra máquina gravou", async () => {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify({ ...DEFAULT_NOTIF_PREFS, notifyOnCancel: true }));
    banco.prefs = {
      ...{ emailFromSettings: "sim" },
      [NOTIF_PREFS_CHAVE_CONTA]: { ...DEFAULT_NOTIF_PREFS, notifyOnCancel: false, notifyOnFailure: false },
    };

    const { result } = renderHook(() => useNotificacoesDeBusca(), { wrapper: envolver(new QueryClient()) });

    await waitFor(() => expect(result.current.notifPrefs.notifyOnFailure).toBe(false));
    expect(result.current.notifPrefs.notifyOnCancel).toBe(false);
    expect(banco.gravacoes.length).toBe(0);
    expect(banco.prefs).toHaveProperty("emailFromSettings", "sim");
    expect(
      (banco.prefs?.[NOTIF_PREFS_CHAVE_CONTA] as Record<string, unknown>).notifyOnCancel,
    ).toBe(false);
  });
});

describe("diálogo de preferências ligado na tela do Oráculo (#877)", () => {
  it("renderiza o diálogo extraído com os 7 controles", async () => {
    const { PreferenciasDeNotificacoesDialog } = await import(
      "../PreferenciasDeNotificacoesDialog"
    );
    const { render, screen } = await import("@testing-library/react");
    const { useState } = await import("react");
    const Tela = () => {
      const [aberto, setAberto] = useState(true);
      const [notifPrefs, setNotifPrefs] = useState(DEFAULT_NOTIF_PREFS);
      return (
        <PreferenciasDeNotificacoesDialog
          open={aberto}
          onOpenChange={setAberto}
          notifPrefs={notifPrefs}
          setNotifPrefs={setNotifPrefs}
          browserNotifPermission="granted"
          requestBrowserNotifPermission={() => {}}
        />
      );
    };
    render(<Tela />);
    expect(screen.getByText("Preferências de notificações")).toBeTruthy();
    expect(screen.getAllByRole("switch")).toHaveLength(6);
    expect(screen.getByText("Restaurar padrões")).toBeTruthy();
  });

  it("a tela do Oráculo importa o diálogo em vez de copiar o bloco", async () => {
    const fs = await import("node:fs");
    const fonte = fs.readFileSync("src/components/lux/LushaIntelligenceView.tsx", "utf8");
    expect(fonte).toContain(
      'from "@/components/lux/lusha/notificacoes/PreferenciasDeNotificacoesDialog"',
    );
    expect(fonte).not.toContain("Controle como voc\u00ea \u00e9 avisado");
  });
});

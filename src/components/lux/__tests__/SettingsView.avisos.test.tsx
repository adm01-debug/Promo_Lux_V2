import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

// Uma linha de `profiles` de mentira, que outra tela pode alterar por fora.
const banco = vi.hoisted(() => ({
  prefs: {} as Record<string, unknown>,
  leituras: 0,
}));
const usuario = vi.hoisted(() => ({ id: "u1", email: "u@x.com" }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () => {
            banco.leituras += 1;
            return Promise.resolve({
              data: { full_name: "Ana", notification_prefs: banco.prefs },
              error: null,
            });
          },
        }),
      }),
      update: (valores: { notification_prefs: Record<string, unknown> }) => ({
        eq: () => ({
          select: async () => {
            banco.prefs = valores.notification_prefs;
            return { data: [{ id: "u1" }], error: null };
          },
        }),
      }),
    }),
  },
}));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: usuario }),
}));
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));
vi.mock("@/hooks/usePermissions", () => ({ useCan: () => false }));
vi.mock("@/hooks/unsaved-changes-context", () => ({
  useUnsavedChanges: () => ({ setHasUnsavedChanges: () => {} }),
}));
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));
// Painéis da aba "Conta" (a inicial): cada um consulta o banco por conta própria.
vi.mock("@/components/lux/settings/AvatarUploader", () => ({
  AvatarUploader: () => null,
}));
vi.mock("@/components/lux/settings/MFASetup", () => ({ MFASetup: () => null }));
vi.mock("@/components/lux/settings/AccountDeletionPanel", () => ({
  AccountDeletionPanel: () => null,
}));
vi.mock("@/components/lux/settings/ActiveSessionsPanel", () => ({
  ActiveSessionsPanel: () => null,
}));
vi.mock("@/components/lux/settings/AuditLogExportPanel", () => ({
  AuditLogExportPanel: () => null,
}));

const { SettingsView } = await import("../SettingsView");

describe("SettingsView — salvar avisos (E051)", () => {
  it("troca só as chaves da tela e mantém o lusha_dm que está na conta", async () => {
    banco.prefs = { signal_notifs: true, lusha_dm: { thresholdMs: 15_000 } };
    render(<SettingsView />);
    await waitFor(() => expect(banco.leituras).toBe(1));
    fireEvent.click(screen.getByRole("button", { name: "Notificações" }));

    // O Oráculo grava em outro computador depois que esta tela já carregou.
    banco.prefs = { signal_notifs: true, lusha_dm: { thresholdMs: 60_000 } };
    fireEvent.click(screen.getAllByRole("switch")[1]); // Sinais de intenção
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar Preferências" }),
    );

    await waitFor(() => expect(banco.prefs.signal_notifs).toBe(false));
    expect(banco.prefs.lusha_dm).toEqual({ thresholdMs: 60_000 });
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * Etapas 156/157/158/159: os paineis restritos a administrador nao devem nem
 * montar para viewer/sdr. O portao real e a regra do banco (migration da etapa
 * 018, as RPCs com has_role e, no caso do chaos, a policy de escrita de
 * feature_flags); isto prova que a interface nao oferece o que sera recusado.
 */
const acesso = vi.hoisted(() => ({ permitido: true }));

vi.mock("@/integrations/supabase/client", () => {
  const builder = new Proxy({} as Record<string, unknown>, {
    get(_t, prop) {
      if (prop === "then")
        return (res: (v: unknown) => void) => res({ data: [], error: null });
      if (prop === "maybeSingle" || prop === "single")
        return () => Promise.resolve({ data: null, error: null });
      return () => builder;
    },
  });
  return {
    supabase: {
      from: () => builder,
      rpc: () => Promise.resolve({ data: [], error: null }),
      functions: { invoke: () => Promise.resolve({ data: null, error: null }) },
    },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: () => {} }),
  ToastProvider: ({ children }: { children: ReactNode }) => children,
}));

// E093: o painel de caos pergunta antes de ligar; o teste só exercita o portão.
vi.mock("@/hooks/useConfirmarAcao", () => ({
  useConfirmarAcao: () => () => Promise.resolve(true),
}));

vi.mock("@/hooks/usePermissions", () => ({
  useCan: () => acesso.permitido,
  usePermissions: () => ({
    role: acesso.permitido ? "admin" : "viewer",
    isOwner: acesso.permitido,
    isAdmin: acesso.permitido,
    isSDR: false,
    isViewer: !acesso.permitido,
    can: () => acesso.permitido,
  }),
}));

import { AuditTrailPanel } from "../AuditTrailPanel";
import { ErrosClientePanel } from "../ErrosClientePanel";
import { VaultCookiesPanel } from "../VaultCookiesPanel";
import { ChaosEngineeringPanel } from "../ChaosEngineeringPanel";
import { RLSDiscoveryView } from "../../settings/RLSDiscoveryView";

function montar(ui: ReactNode) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

const RESTRITO = /Acesso restrito a administradores/i;
const paineis = [
  ["AuditTrailPanel", () => <AuditTrailPanel />],
  ["ErrosClientePanel", () => <ErrosClientePanel />],
  ["VaultCookiesPanel", () => <VaultCookiesPanel />],
  ["ChaosEngineeringPanel", () => <ChaosEngineeringPanel />],
  ["RLSDiscoveryView", () => <RLSDiscoveryView />],
] as const;

describe.each(paineis)("%s", (_nome, renderizar) => {
  it("bloqueia quem nao e administrador", () => {
    acesso.permitido = false;
    montar(renderizar());
    expect(screen.getByText(RESTRITO)).toBeInTheDocument();
  });

  it("libera o administrador", () => {
    acesso.permitido = true;
    montar(renderizar());
    expect(screen.queryByText(RESTRITO)).not.toBeInTheDocument();
  });
});

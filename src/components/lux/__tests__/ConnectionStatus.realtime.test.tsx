import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ConnectionStatus } from "@/components/lux/ConnectionStatus";
import type { ActiveOrgContextValue } from "@/contexts/active-org-context";

const estado = vi.hoisted(() => ({
  realtimeStatus: "conectado" as ActiveOrgContextValue["realtimeStatus"],
  activeOrgId: "org-1" as string | null,
  isDemoMode: false,
}));

vi.mock("@/contexts/active-org-context", async () => {
  const real = await vi.importActual<typeof import("@/contexts/active-org-context")>(
    "@/contexts/active-org-context",
  );
  return {
    ...real,
    useActiveOrganization: () => ({
      activeOrgId: estado.activeOrgId,
      activeOrg: null,
      setActive: () => {},
      isResolvingOrg: false,
      realtimeStatus: estado.realtimeStatus,
    }),
  };
});

vi.mock("@/contexts/demo-context", async () => {
  const real =
    await vi.importActual<typeof import("@/contexts/demo-context")>("@/contexts/demo-context");
  return {
    ...real,
    useDemo: () => ({ isDemoMode: estado.isDemoMode, enterDemo: () => {}, exitDemo: () => {} }),
  };
});

describe("ConnectionStatus - tempo real (F29)", () => {
  beforeEach(() => {
    estado.realtimeStatus = "conectado";
    estado.activeOrgId = "org-1";
    estado.isDemoMode = false;
  });
  it("avisa quando o realtime caiu mesmo com internet", () => {
    estado.realtimeStatus = "desconectado";
    render(<ConnectionStatus />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Tempo real reconectando/);
  });

  it("fica silencioso sem organiza\u00e7\u00e3o ativa (n\u00e3o h\u00e1 canal para cair)", () => {
    estado.realtimeStatus = "desconectado";
    estado.activeOrgId = null;
    const { container } = render(<ConnectionStatus />);
    expect(container).toBeEmptyDOMElement();
  });

  it("fica silencioso na demonstra\u00e7\u00e3o", () => {
    estado.realtimeStatus = "desconectado";
    estado.isDemoMode = true;
    const { container } = render(<ConnectionStatus />);
    expect(container).toBeEmptyDOMElement();
  });

  it("fica silencioso com o canal conectado", () => {
    estado.realtimeStatus = "conectado";
    const { container } = render(<ConnectionStatus />);
    expect(container).toBeEmptyDOMElement();
  });
});

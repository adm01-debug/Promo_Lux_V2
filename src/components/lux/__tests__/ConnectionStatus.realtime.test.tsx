import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ConnectionStatus } from "@/components/lux/ConnectionStatus";
import type { ActiveOrgContextValue } from "@/contexts/active-org-context";

const estado = vi.hoisted(() => ({
  realtimeStatus: "conectado" as ActiveOrgContextValue["realtimeStatus"],
}));

vi.mock("@/contexts/active-org-context", async () => {
  const real = await vi.importActual<typeof import("@/contexts/active-org-context")>(
    "@/contexts/active-org-context",
  );
  return {
    ...real,
    useActiveOrganization: () => ({
      activeOrgId: "org-1",
      activeOrg: null,
      setActive: () => {},
      isResolvingOrg: false,
      realtimeStatus: estado.realtimeStatus,
    }),
  };
});

describe("ConnectionStatus - tempo real (F29)", () => {
  it("avisa quando o realtime caiu mesmo com internet", () => {
    estado.realtimeStatus = "desconectado";
    render(<ConnectionStatus />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Tempo real reconectando/);
  });

  it("fica silencioso com o canal conectado", () => {
    estado.realtimeStatus = "conectado";
    const { container } = render(<ConnectionStatus />);
    expect(container).toBeEmptyDOMElement();
  });
});

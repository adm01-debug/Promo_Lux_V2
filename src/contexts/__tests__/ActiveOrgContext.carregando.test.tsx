import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const { mockOrgs } = vi.hoisted(() => ({
  mockOrgs: {
    value: [] as {
      organization_id: string;
      role: string;
      organizations: {
        id: string;
        name: string;
        slug: string;
        owner_id: string;
      };
    }[],
    isPending: false,
  },
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("@/hooks/useOrganizations", () => ({
  useMyOrganizations: () => ({
    data: mockOrgs.value,
    isPending: mockOrgs.isPending,
  }),
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));

import { ActiveOrgProvider } from "../ActiveOrgContext";
import { useActiveOrganization } from "../active-org-context";

function Probe() {
  const { isResolvingOrg, activeOrgId } = useActiveOrganization();
  return (
    <span data-testid="sinal">{`${isResolvingOrg}|${activeOrgId ?? "nula"}`}</span>
  );
}

describe("ActiveOrgProvider - aviso de organizacao carregando (etapa 258)", () => {
  beforeEach(() => {
    localStorage.clear();
    mockOrgs.value = [];
    mockOrgs.isPending = false;
  });

  it("sinaliza enquanto a lista de vinculos ainda esta carregando", () => {
    mockOrgs.isPending = true;
    render(
      <ActiveOrgProvider>
        <Probe />
      </ActiveOrgProvider>,
    );
    expect(screen.getByTestId("sinal").textContent).toBe("true|nula");
  });

  it("nao sinaliza quando a organizacao ja esta ativa", () => {
    localStorage.setItem("lux:active-org", "org-a");
    mockOrgs.value = [
      {
        organization_id: "org-a",
        role: "owner",
        organizations: { id: "org-a", name: "A", slug: "a", owner_id: "u" },
      },
    ];
    render(
      <ActiveOrgProvider>
        <Probe />
      </ActiveOrgProvider>,
    );
    expect(screen.getByTestId("sinal").textContent).toBe("false|org-a");
  });

  it("nao sinaliza carregamento para quem nao esta logado", () => {
    render(
      <ActiveOrgProvider>
        <Probe />
      </ActiveOrgProvider>,
    );
    expect(screen.getByTestId("sinal").textContent).toBe("false|nula");
  });
});

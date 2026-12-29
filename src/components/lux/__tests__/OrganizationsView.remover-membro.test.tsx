// E031: remover um membro avisa o que ficaria sem responsavel e oferece
// transferir antes; a contagem vem do banco (o RLS esconde o que e privado).
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OrganizationsView } from "@/components/lux/OrganizationsView";

const h = vi.hoisted(() => ({
  rpc: vi.fn(),
  remover: vi.fn(),
  papel: "admin",
}));

const zerado = {
  empresas: 0,
  negocios: 0,
  tarefas: 0,
  atividades: 0,
  campanhas: 0,
};

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: h.rpc } }));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "eu" } }),
}));
vi.mock("@/hooks/useOrganizations", async (original) => {
  const mutacao = () => ({
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
  });
  const membro = (
    id: string,
    nome: string,
    role: string,
    scim_active = true,
  ) => ({
    id: `m-${id}`,
    user_id: id,
    role,
    scim_active,
    created_at: "2026-01-01T00:00:00Z",
    profile: { full_name: nome, avatar_url: null },
  });
  return {
    ...(await original<typeof import("@/hooks/useOrganizations")>()),
    useMyOrganizations: () => ({
      data: [{}],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    }),
    useActiveOrganization: () => ({
      activeOrgId: "org",
      activeOrg: {
        organizations: {
          id: "org",
          name: "Acme",
          slug: "acme",
          owner_id: "dono",
        },
      },
      setActive: vi.fn(),
    }),
    useOrgMembers: () => ({
      data: [
        membro("eu", "Eu Mesma", h.papel),
        membro("sai", "Maria Silva", "sdr"),
        membro("fica", "Joao Souza", "sdr"),
        membro("parado", "Ana Suspensa", "sdr", false),
      ],
    }),
    useOrgInvites: () => ({ data: [] }),
    useCreateOrganization: mutacao,
    useCreateInvite: mutacao,
    useRevokeInvite: mutacao,
    useUpdateMemberRole: mutacao,
    useRemoveMember: () => ({ mutate: h.remover }),
    useSetMemberActive: mutacao,
    useTransferOwnership: mutacao,
    useDeleteOrganization: mutacao,
  };
});
vi.mock("@/components/lux/organizations/WorkspaceSelector", () => ({
  WorkspaceSelector: () => null,
}));
vi.mock("@/components/lux/organizations/InviteSection", () => ({
  InviteSection: () => null,
}));
vi.mock("@/components/lux/organizations/ActivityHistory", () => ({
  ActivityHistory: () => null,
}));
vi.mock("@/components/lux/organizations/TeamsSection", () => ({
  TeamsSection: () => null,
}));
vi.mock("@/components/lux/organizations/MembershipAuditLog", () => ({
  MembershipAuditLog: () => null,
}));
vi.mock("@/components/lux/permissions/PermissionsMatrix", () => ({
  PermissionsMatrix: () => null,
}));

const banco = (registros: typeof zerado) => {
  let atuais = registros;
  h.rpc.mockImplementation(async (nome: string) => {
    if (nome === "contar_registros_do_membro")
      return { data: atuais, error: null };
    const movidos = atuais;
    atuais = zerado;
    return { data: movidos, error: null };
  });
};

const abrirRemocao = () => {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <OrganizationsView />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByLabelText("Remover Maria Silva da organizacao"));
};

const remover = () => screen.getByRole("button", { name: "Remover" });

describe("OrganizationsView — remover membro com carteira", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.papel = "admin";
  });

  it("avisa, transfere para quem a pessoa escolher e volta para a remocao", async () => {
    banco({ ...zerado, empresas: 1, campanhas: 2 });
    abrirRemocao();

    expect(
      await screen.findByText(/ficam sem responsável/),
    ).toBeInTheDocument();
    expect(h.rpc).toHaveBeenCalledWith("contar_registros_do_membro", {
      p_org: "org",
      p_de: "sai",
    });

    fireEvent.click(screen.getByRole("button", { name: "Transferir antes" }));
    const transferir = await screen.findByRole("button", {
      name: "Transferir",
    });
    expect(screen.queryByText("Remover membro?")).not.toBeInTheDocument();
    // nada e transferido sozinho: sem destino escolhido o botao fica travado
    expect(transferir).toBeDisabled();

    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    expect(
      screen.queryByRole("option", { name: "Ana Suspensa" }),
    ).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("option", { name: "Joao Souza" }));
    fireEvent.click(transferir);

    expect(await screen.findByText("Remover membro?")).toBeInTheDocument();
    expect(h.rpc).toHaveBeenCalledWith("reatribuir_registros", {
      p_org: "org",
      p_de: "sai",
      p_para: "fica",
    });
    await waitFor(() => expect(remover()).toBeEnabled());
    expect(screen.queryByText(/ficam sem responsável/)).not.toBeInTheDocument();
    expect(h.remover).not.toHaveBeenCalled();

    fireEvent.click(remover());
    expect(h.remover).toHaveBeenCalledWith("m-sai", expect.anything());
  });

  it("nao mostra aviso nem atalho para quem nao tem registro", async () => {
    banco(zerado);
    abrirRemocao();
    await waitFor(() => expect(remover()).toBeEnabled());
    expect(
      screen.queryByRole("button", { name: "Transferir antes" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/ficam sem responsável/)).not.toBeInTheDocument();
  });

  it("avisa quando nao consegue contar, sem impedir a remocao", async () => {
    h.rpc.mockResolvedValue({ data: null, error: new Error("falhou") });
    abrirRemocao();
    expect(
      await screen.findByText(/Não foi possível contar/),
    ).toBeInTheDocument();
    expect(remover()).toBeEnabled();
  });
});

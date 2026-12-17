import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * A-159: o ultimo IP dos membros nao e mais legivel na tabela por
 * `authenticated`; quem e admin recebe as linhas pela RPC
 * `org_member_last_ips`, e quem nao e recebe lista vazia. O teste trava os dois
 * casos na tela e o atalho que leva o IP para o campo de faixa.
 */
const linhasDeIp = vi.hoisted(() => ({
  valor: [
    {
      user_id: "u1",
      nome: "Admin Teste",
      papel: "admin",
      last_known_ip: "203.0.113.7",
    },
    {
      user_id: "u2",
      nome: "Membro Teste",
      papel: "viewer",
      last_known_ip: "198.51.100.4",
    },
  ] as Array<{
    user_id: string;
    nome: string;
    papel: string;
    last_known_ip: string | null;
  }>,
}));

const encadeavel = (resultado: unknown) => {
  const alvo: Record<string, unknown> = {};
  const proxy: unknown = new Proxy(alvo, {
    get(_t, prop) {
      if (prop === "then") {
        return (resolver: (v: unknown) => unknown) =>
          Promise.resolve(resultado).then(resolver);
      }
      return () => proxy;
    },
  });
  return proxy;
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => encadeavel({ data: [], error: null }),
    rpc: vi.fn(async (nome: string) => {
      if (nome === "org_member_last_ips")
        return { data: linhasDeIp.valor, error: null };
      if (nome === "get_my_ip_status") {
        return {
          data: { allowed: true, enabled: false, ip: "203.0.113.7", rules: 0 },
          error: null,
        };
      }
      return { data: null, error: null };
    }),
    auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
  },
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => encadeavel({ data: [], error: null }) },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));
vi.mock("@/hooks/useConfirmarAcao", () => ({
  useConfirmarAcao: () => vi.fn(),
}));

import { IpAllowlistPanel } from "../IpAllowlistPanel";

const renderizar = async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const r = render(
    <QueryClientProvider client={qc}>
      <IpAllowlistPanel />
    </QueryClientProvider>,
  );
  await screen.findByText("Restrição por IP");
  return r;
};

describe("IpAllowlistPanel — último IP por membro (A-159)", () => {
  beforeEach(() => {
    linhasDeIp.valor = [
      {
        user_id: "u1",
        nome: "Admin Teste",
        papel: "admin",
        last_known_ip: "203.0.113.7",
      },
      {
        user_id: "u2",
        nome: "Membro Teste",
        papel: "viewer",
        last_known_ip: "198.51.100.4",
      },
    ];
  });

  it("lista os IPs que a RPC devolve para o admin", async () => {
    await renderizar();
    expect(await screen.findByText("Último IP por membro")).toBeTruthy();
    expect(await screen.findByText("198.51.100.4")).toBeTruthy();
    expect(screen.getByText(/Membro Teste · viewer/)).toBeTruthy();
  });

  it("leva o IP do membro para o campo de faixa como /32", async () => {
    await renderizar();
    const botoes = await screen.findAllByText("Usar faixa");
    fireEvent.click(botoes[1]);
    const campo = screen.getByLabelText("Faixa CIDR") as HTMLInputElement;
    expect(campo.value).toBe("198.51.100.4/32");
  });

  it("esconde o bloco quem não é admin (RPC devolve zero linhas)", async () => {
    linhasDeIp.valor = [];
    await renderizar();
    expect(screen.queryByText("Último IP por membro")).toBeNull();
  });
});

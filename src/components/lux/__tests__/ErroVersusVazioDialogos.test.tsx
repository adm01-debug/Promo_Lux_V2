import type { ReactElement } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-096 (E046) — Auditoria de contas de e-mail e avaliações da empresa. Os hooks são os de verdade: só o cliente do banco é
 * falso, respondendo erro, vazio ou nunca (carregando).
 */

const banco = vi.hoisted(() => ({
  modo: "erro" as "erro" | "vazio" | "pendente" | "erro-na-pagina-2",
  inicio: 0,
  lidas: [] as string[],
  inseridas: [] as string[],
}));

const cliente = vi.hoisted(() => {
  const consulta = (tabela: string) => {
    const alvo: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, falha?: (e: unknown) => unknown) => {
        banco.lidas.push(tabela);
        if (banco.modo === "pendente") return new Promise(() => {});
        const falhou =
          banco.modo === "erro" ||
          (banco.modo === "erro-na-pagina-2" && banco.inicio > 0);
        const linhas =
          banco.modo === "erro-na-pagina-2"
            ? Array.from({ length: 26 }, (_, i) => ({
                id: `a${i}`,
                created_at: "2026-12-01T10:00:00Z",
                action: "create",
                record_id: `conta-${i}`,
              }))
            : [];
        const resposta = falhou
          ? { data: null, error: new Error("banco fora do ar"), count: null }
          : { data: linhas, error: null, count: linhas.length };
        return Promise.resolve(resposta).then(ok, falha);
      },
      insert: () => {
        banco.inseridas.push(tabela);
        return Promise.resolve({ data: null, error: null });
      },
    };
    for (const metodo of ["select", "eq", "is", "in", "order", "limit"]) {
      alvo[metodo] = () => alvo;
    }
    alvo.range = (de: number) => {
      banco.inicio = de;
      return alvo;
    };
    return alvo;
  };
  return {
    from: consulta,
    rpc: () => Promise.resolve({ data: null, error: null }),
  };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: cliente }));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: cliente,
  getActiveOrgId: () => "org-1",
}));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));
vi.mock("@/hooks/useOrganizations", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/hooks/usePermissions", () => ({
  useCan: () => true,
  usePermissions: () => ({ can: () => true }),
}));
const { EmailAccountsAuditPanel } =
  await import("../integrations/EmailAccountsAuditPanel");
const { CompanyReviewsList } = await import("../CompanyReviewsList");
const blocos: Array<{
  nome: string;
  tela: ReactElement;
  tabela: string;
  textoDeVazio: RegExp;
}> = [
  {
    nome: "Auditoria de contas de e-mail",
    tela: <EmailAccountsAuditPanel />,
    tabela: "audit_logs",
    textoDeVazio: /Nenhum evento registrado|0 eventos/,
  },
  {
    nome: "Avaliações da empresa",
    tela: <CompanyReviewsList companyId="c1" />,
    tabela: "company_reviews",
    textoDeVazio: /Nenhuma avaliação registrada/,
  },
];

const abrir = (tela: ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{tela}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  banco.modo = "erro";
  banco.inicio = 0;
  banco.lidas.length = 0;
  banco.inseridas.length = 0;
});

describe.each(blocos)("A-096 — $nome", ({ tela, tabela, textoDeVazio }) => {
  it("com a consulta rejeitada oferece nova tentativa e não afirma que está vazio", async () => {
    abrir(tela);
    const botoes = await screen.findAllByRole("button", {
      name: /Tentar novamente/,
    });
    expect(screen.queryByText(textoDeVazio)).not.toBeInTheDocument();
    const antes = banco.lidas.filter((t) => t === tabela).length;
    fireEvent.click(botoes[0]);
    await waitFor(() =>
      expect(banco.lidas.filter((t) => t === tabela).length).toBeGreaterThan(
        antes,
      ),
    );
  });

  it("enquanto carrega não afirma que está vazio", () => {
    banco.modo = "pendente";
    abrir(tela);
    expect(screen.queryByText(textoDeVazio)).not.toBeInTheDocument();
  });

  it("com resposta vazia mostra o texto de vazio, sem erro", async () => {
    banco.modo = "vazio";
    abrir(tela);
    expect((await screen.findAllByText(textoDeVazio)).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.queryByRole("button", { name: /Tentar novamente/ }),
    ).not.toBeInTheDocument();
  });
});

describe("A-096 — auditoria de contas de e-mail, página seguinte", () => {
  it("falha na página 2 não mostra total zerado e deixa voltar", async () => {
    banco.modo = "erro-na-pagina-2";
    abrir(<EmailAccountsAuditPanel />);
    await screen.findByText("Exibindo 1–25 de 26 · página 1");
    fireEvent.click(screen.getByRole("button", { name: /Próxima/ }));
    await screen.findByRole("button", { name: /Tentar novamente/ });
    expect(screen.queryByText(/Exibindo/)).not.toBeInTheDocument();
    expect(screen.getByText("página 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Anterior/ })).toBeEnabled();
  });
});

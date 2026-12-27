import type { ReactElement } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-096 (E046) — Motivos de perda, auditoria de contas de e-mail, avaliações e
 * histórico do negócio. Os hooks são os de verdade: só o cliente do banco é
 * falso, respondendo erro, vazio ou nunca (carregando).
 */

const banco = vi.hoisted(() => ({
  modo: "erro" as "erro" | "vazio" | "pendente",
  lidas: [] as string[],
  inseridas: [] as string[],
}));

const cliente = vi.hoisted(() => {
  const consulta = (tabela: string) => {
    const alvo: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, falha?: (e: unknown) => unknown) => {
        banco.lidas.push(tabela);
        if (banco.modo === "pendente") return new Promise(() => {});
        const resposta =
          banco.modo === "erro"
            ? { data: null, error: new Error("banco fora do ar"), count: null }
            : { data: [], error: null, count: 0 };
        return Promise.resolve(resposta).then(ok, falha);
      },
      insert: () => {
        banco.inseridas.push(tabela);
        return Promise.resolve({ data: null, error: null });
      },
    };
    for (const metodo of [
      "select",
      "eq",
      "is",
      "in",
      "order",
      "limit",
      "range",
    ]) {
      alvo[metodo] = () => alvo;
    }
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
vi.mock("@/hooks/useRecommendedContent", () => ({
  useRecommendedContent: () => ({ recomendacoes: [] }),
}));
vi.mock("../deals/DealTasksPanel", () => ({ DealTasksPanel: () => null }));

const { LostReasonsDialog } = await import("../deals/LostReasonsDialog");
const { EmailAccountsAuditPanel } =
  await import("../integrations/EmailAccountsAuditPanel");
const { CompanyReviewsList } = await import("../CompanyReviewsList");
const { DealDetailDrawer } = await import("../deals/DealDetailDrawer");

const negocio = {
  id: "d1",
  title: "Negócio Alfa",
  value: 1000,
  currency: "BRL",
  stage_id: null,
  version: 1,
} as never;

const blocos: Array<{
  nome: string;
  tela: ReactElement;
  tabela: string;
  textoDeVazio: RegExp;
}> = [
  {
    nome: "Motivos de perda",
    tela: <LostReasonsDialog open onOpenChange={() => {}} deals={[]} />,
    tabela: "deal_lost_reasons",
    textoDeVazio: /Nenhum motivo cadastrado|Nenhum negócio perdido/,
  },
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
  {
    nome: "Histórico do negócio",
    tela: <DealDetailDrawer deal={negocio} open onOpenChange={() => {}} />,
    tabela: "deal_activities",
    textoDeVazio: /Nenhuma atividade ainda/,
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

describe("A-096 — catálogo de motivos de perda", () => {
  it("leitura que falhou não semeia os motivos padrão por cima do catálogo", async () => {
    abrir(<LostReasonsDialog open onOpenChange={() => {}} deals={[]} />);
    await screen.findAllByRole("button", { name: /Tentar novamente/ });
    expect(banco.inseridas).toEqual([]);
  });
});

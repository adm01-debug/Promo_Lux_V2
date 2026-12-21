import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const dbState = {
  empresas: [{ id: "emp-1", name: "Acme Ltda" }],
  inserts: [] as Record<string, unknown>[],
};

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: (tabela: string) => {
      if (tabela === "companies") {
        const cadeia = {
          select: () => cadeia,
          is: () => cadeia,
          order: () => cadeia,
          limit: () => Promise.resolve({ data: dbState.empresas, error: null }),
        };
        return cadeia;
      }
      return {
        insert: (linha: Record<string, unknown>) => {
          dbState.inserts.push(linha);
          return {
            select: () => ({
              single: () =>
                Promise.resolve({ data: { id: "novo-1" }, error: null }),
            }),
          };
        },
        update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      };
    },
  },
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

import { StakeholderEditDialog } from "../stakeholders/StakeholderEditDialog";

function renderizar(
  props: Partial<React.ComponentProps<typeof StakeholderEditDialog>>,
) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <StakeholderEditDialog
        stakeholder={null}
        open
        onOpenChange={() => {}}
        {...props}
      />
    </QueryClientProvider>,
  );
}

describe("StakeholderEditDialog — criação (item 51)", () => {
  beforeEach(() => {
    dbState.inserts = [];
  });

  it("sem empresa em contexto pede a empresa antes de deixar criar", async () => {
    renderizar({});
    expect(screen.getByText("Novo stakeholder")).toBeInTheDocument();
    expect(screen.getByText("Empresa *")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /criar/i })).toBeDisabled();
  });

  it("com empresa em contexto não pede empresa e cria vinculado", async () => {
    const onSalvo = vi.fn();
    renderizar({ companyId: "emp-9", companyNome: "Acme Ltda", onSalvo });
    expect(screen.queryByText("Empresa *")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/nome \*/i), {
      target: { value: "Maria Souza" },
    });
    fireEvent.click(screen.getByRole("button", { name: /criar/i }));

    await waitFor(() => expect(dbState.inserts).toHaveLength(1));
    expect(dbState.inserts[0]).toMatchObject({
      full_name: "Maria Souza",
      company_id: "emp-9",
      role: null,
    });
    await waitFor(() => expect(onSalvo).toHaveBeenCalledWith("novo-1"));
  });

  it("criar sem empresa escolhida fica bloqueado no botão", async () => {
    renderizar({});
    fireEvent.change(screen.getByLabelText(/nome \*/i), {
      target: { value: "Sem empresa" },
    });
    expect(screen.getByRole("button", { name: /criar/i })).toBeDisabled();
    expect(dbState.inserts).toHaveLength(0);
  });

  it("mostra o nome da empresa escolhida na descrição da criação", async () => {
    renderizar({});
    const trigger = screen.getByLabelText("Empresa *");
    await waitFor(() => expect(trigger).not.toBeDisabled());
    fireEvent.pointerDown(trigger, {
      button: 0,
      ctrlKey: false,
      pointerType: "mouse",
    });
    fireEvent.click(await screen.findByRole("option", { name: "Acme Ltda" }));
    expect(screen.getByText(/Contato da empresa Acme Ltda/)).toBeInTheDocument();
  });
});

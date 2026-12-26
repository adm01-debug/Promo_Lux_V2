import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ImportCompaniesDialog } from "../ImportCompaniesDialog";

const banco = vi.hoisted(() => ({
  existentes: [] as { name: string; cnpj: string | null }[],
  inseridas: [] as Record<string, unknown>[],
  tetoPorResposta: 2,
}));

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

vi.mock("@/integrations/supabase/withOrg", () => ({
  getActiveOrgId: () => "org-1",
  db: {
    from: () => ({
      select: () => ({
        order: () => ({
          // Como o servidor real: devolve no máximo o teto, mesmo que peçam mais.
          range: async (de: number) => ({
            data: banco.existentes.slice(de, de + banco.tetoPorResposta),
            error: null,
          }),
        }),
      }),
      insert: async (linhas: Record<string, unknown>[]) => {
        banco.inseridas.push(...linhas);
        return { error: null };
      },
    }),
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: "u-1" } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({ limit: async () => ({ data: [], error: null }) }),
        }),
      }),
      insert: async () => ({ error: null }),
    }),
  },
}));

function abrirCom(texto: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ImportCompaniesDialog />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: /importar csv/i }));
  const arquivo = new File([texto], "clientes.csv", { type: "text/csv" });
  // O File do jsdom não implementa arrayBuffer().
  Object.defineProperty(arquivo, "arrayBuffer", {
    value: async () => new TextEncoder().encode(texto).buffer,
  });
  const input = document.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [arquivo] } });
}

const linhaDa = (coluna: string) =>
  screen
    .getByLabelText(`Campo da coluna ${coluna}`)
    .closest("li") as HTMLElement;

describe("ImportCompaniesDialog — conferir colunas", () => {
  beforeEach(() => {
    banco.existentes = [];
    banco.inseridas = [];
  });

  it("mostra o campo sugerido e marca coluna desconhecida como 'não importada'", async () => {
    abrirCom("Razão social;Vendedor\nAcme;Maria\n");

    expect(await screen.findByText("Conferir colunas")).toBeInTheDocument();
    expect(screen.getByLabelText("Campo da coluna Razão social")).toHaveValue(
      "name",
    );
    expect(screen.getByLabelText("Campo da coluna Vendedor")).toHaveValue("");
    expect(
      within(linhaDa("Vendedor")).getByText("não importada"),
    ).toBeInTheDocument();
    expect(
      within(linhaDa("Razão social")).queryByText("não importada"),
    ).not.toBeInTheDocument();
    expect(banco.inseridas).toEqual([]);
  });

  it("só importa depois que o usuário aponta a coluna do nome, respeitando o que ignorou", async () => {
    abrirCom("Cliente;Setor\nAcme;Indústria\n");

    const importar = await screen.findByRole("button", {
      name: "Importar 1 linha(s)",
    });
    expect(importar).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Campo da coluna Cliente"), {
      target: { value: "name" },
    });
    fireEvent.change(screen.getByLabelText("Campo da coluna Setor"), {
      target: { value: "" },
    });
    fireEvent.click(importar);

    await waitFor(() => expect(banco.inseridas).toHaveLength(1));
    expect(banco.inseridas[0]).toEqual({
      name: "Acme",
      source: "import",
      user_id: "u-1",
    });
  });

  it("um campo escolhido em outra coluna sai da anterior", async () => {
    abrirCom("Nome;Fantasia\nAcme Ltda;Acme\n");

    fireEvent.change(await screen.findByLabelText("Campo da coluna Fantasia"), {
      target: { value: "name" },
    });

    expect(screen.getByLabelText("Campo da coluna Nome")).toHaveValue("");
    expect(screen.getByLabelText("Campo da coluna Fantasia")).toHaveValue(
      "name",
    );
  });

  it("ignora duplicada que só aparece depois da primeira página do banco", async () => {
    banco.existentes = ["A", "B", "C", "D", "Acme"].map((name) => ({
      name,
      cnpj: null,
    }));
    abrirCom("nome\nAcme\nNova\n");

    fireEvent.click(
      await screen.findByRole("button", { name: "Importar 2 linha(s)" }),
    );

    expect(
      await screen.findByText("1 duplicada(s) ignorada(s)"),
    ).toBeInTheDocument();
    expect(banco.inseridas.map((c) => c.name)).toEqual(["Nova"]);
  });
});

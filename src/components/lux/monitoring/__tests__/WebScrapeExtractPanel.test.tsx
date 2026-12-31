import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const estado = vi.hoisted(() => ({
  flag: false,
  invocacoes: [] as { nome: string; body: unknown }[],
  resposta: {
    data: { extracted: { nome_empresa: "ACME" }, usage: null },
    error: null,
  } as {
    data: unknown;
    error: { message: string } | null;
  },
}));

vi.mock("@/hooks/useFeatureFlags", () => ({
  useFeatureFlag: (nome: string) =>
    nome === "web_scrape_extract_enabled" && estado.flag,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({
          data: { session: { access_token: "token-de-teste" } },
          error: null,
        }),
    },
  },
}));

vi.stubGlobal("fetch", (url: string, init: { body?: string }) => {
  const nome = new URL(url).pathname.split("/").pop() ?? "";
  estado.invocacoes.push({
    nome,
    body: init?.body ? JSON.parse(init.body) : undefined,
  });
  const { data, error } = estado.resposta;
  return Promise.resolve({
    ok: !error,
    status: error ? 403 : 200,
    json: () => Promise.resolve(error ? { error: error.message } : data),
  });
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { WebScrapeExtractPanel } from "../WebScrapeExtractPanel";
import { lerSchema } from "../webScrapeExtract";

function renderPainel(extraidoSalvo: unknown = null) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <WebScrapeExtractPanel
        taskId="11111111-1111-4111-8111-111111111111"
        extraidoSalvo={extraidoSalvo}
      />
    </QueryClientProvider>,
  );
}

describe("lerSchema", () => {
  it("aceita objeto e recusa JSON inválido ou vazio", () => {
    expect(lerSchema('{"a":"string"}')).toEqual({ schema: { a: "string" } });
    expect(lerSchema("{a")).toEqual({ erro: "O schema não é um JSON válido." });
    expect(lerSchema("{}")).toHaveProperty("erro");
    expect(lerSchema("[1]")).toHaveProperty("erro");
  });
});

describe("WebScrapeExtractPanel", () => {
  beforeEach(() => {
    estado.flag = false;
    estado.invocacoes = [];
    estado.resposta = {
      data: { extracted: { nome_empresa: "ACME" }, usage: null },
      error: null,
    };
  });

  it("com a flag desligada explica o motivo e não oferece o botão", () => {
    renderPainel();
    expect(screen.getByText(/Desligada nesta conta/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Extrair com IA/ }),
    ).not.toBeInTheDocument();
  });

  it("mostra a extração já salva mesmo com a flag desligada", () => {
    renderPainel({ nome_empresa: "Salva" });
    expect(screen.getByLabelText("Dados extraídos")).toHaveValue(
      JSON.stringify({ nome_empresa: "Salva" }, null, 2),
    );
  });

  it("chama web-scrape-extract com task, schema e instrução e mostra o resultado", async () => {
    estado.flag = true;
    renderPainel();
    fireEvent.change(screen.getByLabelText("Instrução (opcional)"), {
      target: { value: "só contatos" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Extrair com IA/ }));
    await waitFor(() => expect(estado.invocacoes).toHaveLength(1));
    expect(estado.invocacoes[0].nome).toBe("web-scrape-extract");
    expect(estado.invocacoes[0].body).toMatchObject({
      task_id: "11111111-1111-4111-8111-111111111111",
      instruction: "só contatos",
      schema: expect.objectContaining({ nome_empresa: "string" }),
    });
    expect(await screen.findByLabelText("Dados extraídos")).toHaveValue(
      JSON.stringify({ nome_empresa: "ACME" }, null, 2),
    );
  });

  it("mostra o que a IA trouxe fora do schema como descartado (E076)", async () => {
    estado.flag = true;
    estado.resposta = {
      data: {
        extracted: { nome_empresa: "ACME" },
        descartados: [
          {
            campo: "inventado",
            motivo: "fora_do_schema",
            esperado: "(campo não pedido)",
            recebido: "number",
          },
          {
            campo: "endereco",
            motivo: "tipo_errado",
            esperado: "string",
            recebido: "number",
          },
        ],
        usage: null,
      },
      error: null,
    };
    renderPainel();
    fireEvent.click(screen.getByRole("button", { name: /Extrair com IA/ }));
    const lista = await screen.findByRole("status");
    expect(lista).toHaveTextContent("Descartados (2)");
    expect(lista).toHaveTextContent("inventado");
    expect(lista).toHaveTextContent("não pedido no schema");
    expect(lista).toHaveTextContent("esperado string, veio number");
    expect(await screen.findByLabelText("Dados extraídos")).toHaveValue(
      JSON.stringify({ nome_empresa: "ACME" }, null, 2),
    );
  });

  it("não chama a edge com schema inválido", () => {
    estado.flag = true;
    renderPainel();
    fireEvent.change(screen.getByLabelText("Campos a extrair (JSON)"), {
      target: { value: "{x" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Extrair com IA/ }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "O schema não é um JSON válido.",
    );
    expect(estado.invocacoes).toHaveLength(0);
  });

  it("mostra o erro da edge", async () => {
    estado.flag = true;
    estado.resposta = { data: null, error: { message: "extract_disabled" } };
    renderPainel();
    fireEvent.click(screen.getByRole("button", { name: /Extrair com IA/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "extract_disabled",
    );
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const banco = vi.hoisted(() => ({
  modo: "ok" as "ok" | "erro" | "pendente" | "vazio",
  invoke: vi.fn(),
}));
const aviso = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/lib/aviso", () => ({ toast: aviso }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/integrations/supabase/client", () => {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    maybeSingle: () => {
      if (banco.modo === "pendente") return new Promise(() => {});
      if (banco.modo === "erro") {
        return Promise.resolve({ data: null, error: new Error("fora do ar") });
      }
      return Promise.resolve({
        data:
          banco.modo === "vazio"
            ? null
            : { id: "i1", config: { api_token: "x" }, last_synced_at: null },
        error: null,
      });
    },
  };
  return {
    supabase: {
      from: () => consulta,
      auth: {
        getSession: () =>
          Promise.resolve({ data: { session: { access_token: "t" } } }),
      },
      functions: { invoke: banco.invoke },
    },
  };
});

const { CrmPanel } = await import("../settings/CrmPanel");
const { CONECTORES_CRM } = await import("../settings/crm-conectores");
const pipedrive = CONECTORES_CRM.find((c) => c.provider === "pipedrive")!;

const abrir = (conector = pipedrive) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <CrmPanel conector={conector} />
    </QueryClientProvider>,
  );
};

const resposta = (pull: Record<string, unknown>) => ({
  data: { companies_synced: 2, criadas: 0, atualizadas: 2, falhas: 0, pull },
  error: null,
});

const sincronizar = async () =>
  fireEvent.click(
    await screen.findByRole("button", { name: /Sincronizar agora/ }),
  );

beforeEach(() => {
  banco.modo = "ok";
  banco.invoke.mockReset();
  aviso.success.mockReset();
  aviso.error.mockReset();
});

describe("CrmPanel — contas do CRM sem correspondente (E086)", () => {
  it("pede envio e volta, e mostra quantas contas ficaram de fora", async () => {
    banco.invoke.mockResolvedValue(resposta({ unmatched: 3, errors: [] }));
    abrir();
    await sincronizar();
    expect(
      await screen.findByText(
        "3 contas do CRM sem correspondente no LUX, entre as alteradas desde a sincronização anterior (na primeira, nos últimos 7 dias)",
      ),
    ).toBeInTheDocument();
    expect(banco.invoke).toHaveBeenCalledWith("pipedrive-sync", {
      body: { org_id: "org-1", action: "both" },
    });
    expect(aviso.error).not.toHaveBeenCalled();
  });

  it("sem conta de fora não mostra aviso; falha na volta não passa calada", async () => {
    banco.invoke.mockResolvedValue(
      resposta({ unmatched: 0, errors: ["leitura do Pipedrive: 401"] }),
    );
    abrir();
    await sincronizar();
    await vi.waitFor(() =>
      expect(aviso.error).toHaveBeenCalledWith(
        "Falha ao trazer do Pipedrive: leitura do Pipedrive: 401",
      ),
    );
    expect(screen.queryByText(/sem correspondente/)).not.toBeInTheDocument();
  });

  it("leitura que falhou oferece nova tentativa em vez de 'Nao configurado'", async () => {
    banco.modo = "erro";
    abrir();
    expect(
      await screen.findByRole("button", { name: /Tentar novamente/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nao configurado")).not.toBeInTheDocument();
  });

  it("enquanto carrega não afirma que o CRM não está configurado", () => {
    banco.modo = "pendente";
    abrir();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Carregando Pipedrive",
    );
    expect(screen.queryByText("Nao configurado")).not.toBeInTheDocument();
  });

  it("sem integração gravada mostra 'Nao configurado'", async () => {
    banco.modo = "vazio";
    abrir();
    expect(await screen.findByText("Nao configurado")).toBeInTheDocument();
  });
});

describe("CrmPanel — a tela diz que o CRM também sobrescreve o LUX (E086)", () => {
  // O botão e a rotina `crm-sync-6h` pedem `action: "both"`: a volta grava por
  // cima do LUX exatamente estes campos (ver as três edge functions `*-sync`).
  it.each([
    [
      "hubspot",
      "sobrescreve no LUX nome, telefone, cidade e setor da empresa e título, valor e data prevista do negócio",
    ],
    ["salesforce", "sobrescreve no LUX nome, telefone, setor e cidade"],
    ["pipedrive", "sobrescreve no LUX nome e endereço"],
  ])("%s", async (provider, trecho) => {
    banco.modo = "vazio";
    abrir(CONECTORES_CRM.find((c) => c.provider === provider)!);
    expect(await screen.findByText(trecho, { exact: false })).toHaveTextContent(
      "a cada 6 horas",
    );
  });

  it("a ajuda do HubSpot pede os escopos que o envio e a volta usam", async () => {
    banco.modo = "vazio";
    abrir(CONECTORES_CRM.find((c) => c.provider === "hubspot")!);
    const ajuda = await screen.findByText(/Private App no HubSpot/);
    for (const escopo of [
      "leitura e escrita",
      "crm.objects.companies",
      "crm.objects.deals",
      "crm.objects.contacts",
    ]) {
      expect(ajuda).toHaveTextContent(escopo);
    }
  });
});

// E168 (Q04-J7): a raspagem entrega as credenciais de proxy ao scraper externo,
// então a consulta a `org_proxies` (com a chave de serviço, sem RLS) tem de ser
// filtrada pela organização de quem pediu. Executa o handler de verdade.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  filtroEq,
  AMBIENTE,
} from "../../_shared/__tests__/_shims/edge";

const ORG = "11111111-1111-4111-8111-111111111111";
const PROXIES = [
  { organization_id: ORG, url: "http://proxy-da-casa:8080" },
  {
    organization_id: "22222222-2222-4222-8222-222222222222",
    url: "http://proxy-alheio:8080",
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function criarBusca(config: Record<string, unknown> = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ id: "externo-1" })),
  );
  for (const nivel of ["log", "warn", "error", "info"] as const)
    vi.spyOn(console, nivel).mockImplementation(() => {});
  const { handler, banco } = await carregarEdge(() => import("../index.ts"), {
    GOOGLE_MAPS_API_KEY: "",
  });
  banco.responder = (c) => {
    if (c.tabela === "organization_members")
      return { data: [{ organization_id: ORG }] };
    if (c.tabela === "org_proxies") {
      // Como o banco: sem o filtro, viriam os proxies de todas as empresas.
      const org = filtroEq(c, "organization_id");
      return {
        data: PROXIES.filter(
          (p) => org === undefined || p.organization_id === org,
        ),
      };
    }
    if (c.tabela === "scrape_jobs") return { data: { id: "job-1" } };
    return undefined;
  };
  await handler(
    new Request(
      `${AMBIENTE.SUPABASE_URL}/functions/v1/gmaps-proxy?action=create`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer jwt-do-usuario",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "busca",
          config: { keywords: ["padaria"], ...config },
        }),
      },
    ),
  );
  const job = banco.consultas.find(
    (c) => c.tabela === "scrape_jobs" && c.acao === "insert",
  )!;
  return {
    consultasDeProxy: banco.consultas.filter((c) => c.tabela === "org_proxies"),
    proxiesDoJob: (job.dados as { config: { proxies: string[] } }).config
      .proxies,
  };
}

describe("gmaps-proxy: proxies só da organização do pedido", () => {
  it("toda consulta a org_proxies filtra pela organização de quem pediu", async () => {
    const { consultasDeProxy, proxiesDoJob } = await criarBusca();
    expect(consultasDeProxy.length).toBeGreaterThan(0);
    for (const c of consultasDeProxy)
      expect(filtroEq(c, "organization_id")).toBe(ORG);
    expect(proxiesDoJob).toEqual(["http://proxy-da-casa:8080"]);
  });

  it("proxies informados no pedido dispensam a consulta", async () => {
    const { consultasDeProxy, proxiesDoJob } = await criarBusca({
      proxies: ["http://meu:1"],
    });
    expect(consultasDeProxy).toHaveLength(0);
    expect(proxiesDoJob).toEqual(["http://meu:1"]);
  });
});

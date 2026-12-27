// E162 (Q04-J2): quem paga a raspagem e o que acontece com o pedido repetido.
// Executa o handler de verdade e confere o que ele grava.
import { describe, expect, it } from "vitest";
import {
  carregarEdge,
  filtroEq,
  pedido,
  type BancoFalso,
  type Consulta,
} from "../../_shared/__tests__/_shims/edge";

const ORG = "11111111-1111-4111-8111-111111111111";
const ORG_ALHEIA = "22222222-2222-4222-8222-222222222222";

async function montar(
  extra: (c: Consulta) => ReturnType<BancoFalso["responder"]> = () => undefined,
) {
  const edge = await carregarEdge(() => import("../index.ts"));
  edge.banco.responder = (c) => {
    const r = extra(c);
    if (r) return r;
    if (c.tabela === "organization_members") {
      const pedida = filtroEq(c, "organization_id");
      return {
        data: !pedida || pedida === ORG ? { organization_id: ORG } : null,
      };
    }
    if (c.rpc === "check_org_function_rate_limit")
      return { data: [{ allowed: true, current_count: 1 }] };
    if (c.acao === "insert")
      return { data: { id: "tarefa-1", trace_id: "rastro-1" } };
    return undefined;
  };
  return edge;
}

const inseridos = (banco: BancoFalso) =>
  banco.consultas.filter(
    (c) => c.tabela === "web_scrape_queue" && c.acao === "insert",
  );

const corpo = (extra: Record<string, unknown> = {}) => ({
  url: "https://empresa.example.com",
  organization_id: ORG,
  ...extra,
});

describe("web-scrape-enqueue: organização e pedido repetido", () => {
  it("organização ativa válida é a que paga a tarefa", async () => {
    const { handler, banco } = await montar();
    const res = await handler(pedido(corpo()));
    expect(res.status).toBe(202);
    expect(inseridos(banco)[0].dados).toMatchObject({
      organization_id: ORG,
      user_id: "usuario-1",
    });
    const conferencia = banco.consultas.find(
      (c) => c.tabela === "organization_members",
    )!;
    expect(filtroEq(conferencia, "user_id")).toBe("usuario-1");
  });

  it("organização alheia recebe 403 sem enfileirar", async () => {
    const { handler, banco } = await montar();
    const res = await handler(pedido(corpo({ organization_id: ORG_ALHEIA })));
    expect(res.status).toBe(403);
    expect(inseridos(banco)).toHaveLength(0);
  });

  it("usuário sem organização recebe 403 sem enfileirar", async () => {
    const { handler, banco } = await montar((c) =>
      c.tabela === "organization_members" ? { data: null } : undefined,
    );
    const res = await handler(pedido(corpo({ organization_id: undefined })));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "no_organization" });
    expect(inseridos(banco)).toHaveLength(0);
  });

  it("pedido repetido (23505) devolve a tarefa existente em vez de criar outra", async () => {
    const { handler, banco } = await montar((c) => {
      if (c.tabela !== "web_scrape_queue") return undefined;
      if (c.acao === "insert")
        return { error: { code: "23505", message: "duplicate key" } };
      return {
        data: {
          id: "tarefa-antiga",
          trace_id: "rastro-antigo",
          status: "queued",
        },
      };
    });
    const res = await handler(pedido(corpo()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: "tarefa-antiga",
      trace_id: "rastro-antigo",
      status: "queued",
      deduplicated: true,
    });
    const busca = banco.consultas.find(
      (c) => c.tabela === "web_scrape_queue" && c.acao === "select",
    )!;
    expect(filtroEq(busca, "organization_id")).toBe(ORG);
    expect(busca.filtros).toContainEqual([
      "in",
      "status",
      ["queued", "processing"],
    ]);
  });
});

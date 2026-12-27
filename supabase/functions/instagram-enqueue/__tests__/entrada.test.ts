// E162 (A-126, Q04-J2): o enfileiramento do Instagram gasta API paga. Executa o
// handler de verdade e confere o que ele grava.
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
    if (c.acao === "insert")
      return { data: { id: "fila-1", trace_id: "rastro-1" } };
    return undefined;
  };
  return edge;
}

const inseridos = (banco: BancoFalso) =>
  banco.consultas.filter(
    (c) => c.tabela === "instagram_scrape_queue" && c.acao === "insert",
  );

const corpo = (extra: Record<string, unknown> = {}) => ({
  target_type: "profile",
  target_value: "@Empresa",
  organization_id: ORG,
  ...extra,
});

describe("instagram-enqueue: entrada", () => {
  it.each([
    ["profile", 260],
    ["posts", 210],
    ["hashtag", 180],
    ["comments", 140],
  ])("prazo (SLA) de %s com 100 itens é %i s", async (tipo, sla) => {
    const { handler, banco } = await montar();
    const res = await handler(
      pedido(corpo({ target_type: tipo, params: { limit: 100 } })),
    );
    expect(res.status).toBe(200);
    expect(inseridos(banco)[0].dados).toMatchObject({
      sla_seconds: sla,
      organization_id: ORG,
    });
  });

  it("sla_seconds informado vence o calculado, e sem limit vale 200 itens", async () => {
    const { handler, banco } = await montar();
    await handler(pedido(corpo({ params: { sla_seconds: 45 } })));
    expect(inseridos(banco)[0].dados).toMatchObject({
      sla_seconds: 45,
      params: { limit: 200 },
      max_attempts: 4,
    });
  });

  it("limit fora da faixa é recusado sem gravar nada", async () => {
    const { handler, banco } = await montar();
    const res = await handler(pedido(corpo({ params: { limit: 100000 } })));
    expect(res.status).toBe(422);
    expect(inseridos(banco)).toHaveLength(0);
  });

  it("pedido repetido (23505) devolve a tarefa que já existe na mesma organização", async () => {
    const { handler, banco } = await montar((c) => {
      if (c.tabela !== "instagram_scrape_queue") return undefined;
      if (c.acao === "insert")
        return { error: { code: "23505", message: "duplicate key" } };
      return { data: { id: "fila-antiga", trace_id: "rastro-antigo" } };
    });
    const res = await handler(pedido(corpo()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      queue_id: "fila-antiga",
      trace_id: "rastro-antigo",
      deduplicated: true,
    });

    const busca = banco.consultas.find(
      (c) => c.tabela === "instagram_scrape_queue" && c.acao === "select",
    )!;
    const gravado = inseridos(banco)[0].dados as { config_hash: string };
    expect(filtroEq(busca, "organization_id")).toBe(ORG);
    expect(filtroEq(busca, "config_hash")).toBe(gravado.config_hash);
    expect(busca.filtros).toContainEqual([
      "in",
      "status",
      ["queued", "running"],
    ]);
  });

  it("erro de banco que não é repetição vira 500", async () => {
    const { handler } = await montar((c) =>
      c.acao === "insert"
        ? { error: { code: "08006", message: "connection failure" } }
        : undefined,
    );
    expect((await handler(pedido(corpo()))).status).toBe(500);
  });

  it("organização alheia recebe 403 sem enfileirar", async () => {
    const { handler, banco } = await montar();
    const res = await handler(pedido(corpo({ organization_id: ORG_ALHEIA })));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "not_a_member" });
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
});

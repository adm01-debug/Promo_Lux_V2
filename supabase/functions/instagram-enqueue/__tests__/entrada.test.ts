<<<<<<< HEAD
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
=======
import { describe, expect, it } from 'vitest';
import {
  CUSTO_POR_ITEM,
  SLA_BASE_SEGUNDOS,
  SLA_MAXIMO_SEGUNDOS,
  SLA_MINIMO_SEGUNDOS,
  ehPedidoRepetido,
  respostaEnfileiramento,
  slaDerivado,
  slaDoPedido,
} from '../entrada.ts';
import type { InstagramTargetType } from '../../_shared/instagram-config-hash.ts';
import { CorpoEnfileirarInstagram } from '../schema.ts';

describe('instagram-enqueue: SLA derivado', () => {
  it('soma 60s de base ao custo por item de cada tipo de alvo', () => {
    expect(CUSTO_POR_ITEM.profile).toBe(2.0);
    expect(CUSTO_POR_ITEM.posts).toBe(1.5);
    expect(CUSTO_POR_ITEM.hashtag).toBe(1.2);
    expect(CUSTO_POR_ITEM.comments).toBe(0.8);
    expect(slaDerivado('profile', 100)).toBe(Math.round(60 + 2.0 * 100));
    expect(slaDerivado('posts', 100)).toBe(Math.round(60 + 1.5 * 100));
    expect(slaDerivado('hashtag', 100)).toBe(Math.round(60 + 1.2 * 100));
    expect(slaDerivado('comments', 100)).toBe(Math.round(60 + 0.8 * 100));
  });

  it('respeita o piso de 30s e o teto de 3600s', () => {
    // A base de 60s ja fica acima do piso; o piso existe como rede de
    // seguranca caso a base diminua e continua aplicado por Math.max.
    expect(slaDerivado('comments', 1)).toBe(Math.round(SLA_BASE_SEGUNDOS + 0.8));
    expect(slaDerivado('comments', 1)).toBeGreaterThanOrEqual(SLA_MINIMO_SEGUNDOS);
    // O schema limita limit a 1000, entao o maior SLA pratico e 60+2*1000.
    expect(slaDerivado('profile', 1000)).toBe(Math.round(SLA_BASE_SEGUNDOS + 2.0 * 1000));
    expect(slaDerivado('profile', 1000)).toBeLessThanOrEqual(SLA_MAXIMO_SEGUNDOS);
    // Acima do schema o teto ainda segura.
    expect(slaDerivado('profile', 5000)).toBe(SLA_MAXIMO_SEGUNDOS);
  });

  it('sla_seconds pedido vence o derivado', () => {
    expect(slaDoPedido('profile', 100, 900)).toBe(900);
    expect(slaDoPedido('profile', 100, null)).toBe(slaDerivado('profile', 100));
    expect(slaDoPedido('profile', 100, undefined)).toBe(slaDerivado('profile', 100));
  });

  it('cobre os quatro tipos aceitos pelo schema', () => {
    const tipos: InstagramTargetType[] = ['profile', 'posts', 'hashtag', 'comments'];
    for (const t of tipos) {
      const s = slaDerivado(t, 200);
      expect(s).toBeGreaterThanOrEqual(SLA_MINIMO_SEGUNDOS);
      expect(s).toBeLessThanOrEqual(SLA_MAXIMO_SEGUNDOS);
    }
  });
});

describe('instagram-enqueue: contrato do corpo', () => {
  const base = { target_type: 'profile', target_value: 'perfil' };

  it('aceita limit dentro da faixa e recusa acima de 1000', () => {
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 1000 } }).success).toBe(true);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 1001 } }).success).toBe(false);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 100000 } }).success).toBe(false);
  });

  it('aceita sla_seconds so entre 10 e 3600', () => {
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 10 } }).success).toBe(true);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 3600 } }).success).toBe(true);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 9 } }).success).toBe(false);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 3601 } }).success).toBe(false);
  });

  it('preenche params com objeto vazio quando ausente', () => {
    const r = CorpoEnfileirarInstagram.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.params).toEqual({});
  });

  it('descarta campo desconhecido em vez de recusar', () => {
    const r = CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 50, extra: 1 } });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.params).toEqual({ limit: 50 });
  });

  it('recusa tipo de alvo fora dos quatro previstos', () => {
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, target_type: 'stories' }).success).toBe(false);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, target_type: 'comments' }).success).toBe(true);
  });
});

describe('instagram-enqueue: pedido repetido', () => {
  it('trata 23505 e demais violacoes de unicidade como repetido', () => {
    expect(ehPedidoRepetido('23505')).toBe(true);
    expect(ehPedidoRepetido('23503')).toBe(true);
  });

  it('nao trata erro comum de banco nem ausencia de codigo como repetido', () => {
    expect(ehPedidoRepetido('42P01')).toBe(false);
    expect(ehPedidoRepetido(null)).toBe(false);
    expect(ehPedidoRepetido(undefined)).toBe(false);
    expect(ehPedidoRepetido('')).toBe(false);
  });
});

describe('instagram-enqueue: resposta', () => {
  it('devolve 200 com queue_id, trace_id e deduplicated', () => {
    const r = respostaEnfileiramento({ id: 'q1', trace_id: 't1' }, false);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ queue_id: 'q1', trace_id: 't1', deduplicated: false });
  });

  it('marca deduplicated=true quando devolve a tarefa existente', () => {
    const r = respostaEnfileiramento({ id: 'q1', trace_id: null }, true);
    expect(r.body).toEqual({ queue_id: 'q1', trace_id: null, deduplicated: true });
  });
});
>>>>>>> cae29ee03 (test(fila): provar enfileiramento, alertas da DLQ e retentativa (E162))

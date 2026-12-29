// E168 (Q04-J6): quem pode disparar uma campanha. A função usa a chave de
// serviço, que ignora RLS, então o portão é o único isolamento entre empresas.
import { describe, expect, it } from "vitest";
import {
  carregarEdge,
  filtroEq,
  pedido,
} from "../../_shared/__tests__/_shims/edge";

const ORG = "11111111-1111-4111-8111-111111111111";
const ORG_ALHEIA = "22222222-2222-4222-8222-222222222222";
const CAMPANHA = "33333333-3333-4333-8333-333333333333";
const PAPEIS = ["viewer", "sdr", "manager", "admin"];

/** `papel` é o do usuário em ORG; a campanha pertence a `dona`. */
async function disparar(corpo: unknown, { papel = "sdr", dona = ORG } = {}) {
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  banco.responder = (c) => {
    if (c.rpc === "has_org_role") {
      const { _org_id, _user_id, _min_role } = c.dados as Record<
        string,
        string
      >;
      return {
        data:
          _user_id === "usuario-1" &&
          _org_id === ORG &&
          PAPEIS.indexOf(papel) >= PAPEIS.indexOf(_min_role),
      };
    }
    if (c.tabela === "campaigns") {
      // A primeira leitura busca só o dono; a segunda monta o lote.
      return c.filtros.some((f) => f[0] === "maybeSingle")
        ? { data: { organization_id: dona } }
        : { data: [] };
    }
    return undefined;
  };
  const res = await handler(pedido(corpo));
  return {
    status: res.status,
    corpo: (await res.json()) as Record<string, unknown>,
    // Só o montador do lote filtra por status: se apareceu, passou do portão.
    lote: banco.consultas.find(
      (c) => c.tabela === "campaigns" && filtroEq(c, "status") === "active",
    ),
  };
}

describe("campaign-dispatch: portão do disparo manual", () => {
  it("sem campaign_id recebe 403 (usuário não dispara o lote inteiro)", async () => {
    const r = await disparar({});
    expect(r.status).toBe(403);
    expect(r.corpo).toMatchObject({ error: "forbidden_bulk_dispatch" });
    expect(r.lote).toBeUndefined();
  });

  it("campanha de outra empresa recebe 403", async () => {
    const r = await disparar(
      { campaign_id: CAMPANHA },
      { papel: "admin", dona: ORG_ALHEIA },
    );
    expect(r.status).toBe(403);
    expect(r.corpo).toMatchObject({ error: "forbidden_organization" });
    expect(r.lote).toBeUndefined();
  });

  it("papel de leitor recebe 403", async () => {
    const r = await disparar({ campaign_id: CAMPANHA }, { papel: "viewer" });
    expect(r.status).toBe(403);
    expect(r.lote).toBeUndefined();
  });

  it("sdr da própria empresa passa e só alcança a campanha pedida", async () => {
    const r = await disparar({ campaign_id: CAMPANHA });
    expect(r.status).toBe(200);
    expect(filtroEq(r.lote!, "id")).toBe(CAMPANHA);
  });
});

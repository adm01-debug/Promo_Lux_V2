// Executa o `index.ts` de uma edge function dentro do vitest: captura o handler
// entregue ao `Deno.serve` e troca o banco por um falso que anota cada consulta.
import { vi } from "vitest";

export interface Consulta {
  tabela?: string;
  rpc?: string;
  acao: "select" | "insert" | "update" | "upsert" | "delete" | "rpc";
  dados?: unknown;
  /** Filtros e modificadores na ordem em que o código os chamou. */
  filtros: [string, ...unknown[]][];
  /** Chave usada no `createClient`: separa o cliente do usuário do de serviço. */
  chave: string;
}

export interface Resposta {
  data?: unknown;
  error?: unknown;
  count?: number | null;
}

export interface BancoFalso {
  usuario: { id: string; email?: string } | null;
  /**
   * E503: quando definido, o `getUser` resolve SÓ pelos tokens deste mapa
   * (token `Bearer <x>` -> usuário). Sem ele, vale o `banco.usuario` de sempre,
   * inclusive quando o cliente manda um `Authorization` qualquer — foi assim
   * que os testes anteriores (ex.: E167) passaram.
   */
  usuarioPorToken?: Record<string, { id: string; email?: string }>;
  responder: (c: Consulta) => Resposta | undefined;
  consultas: Consulta[];
}

export type Handler = (req: Request) => Response | Promise<Response>;

export const AMBIENTE = {
  SUPABASE_URL: "https://projeto.teste",
  SUPABASE_ANON_KEY: "chave-anon",
  SUPABASE_SERVICE_ROLE_KEY: "chave-servico",
};

/** Valor do filtro `.eq(coluna, ...)` da consulta. */
export function filtroEq(c: Consulta, coluna: string): unknown {
  return c.filtros.find((f) => f[0] === "eq" && f[1] === coluna)?.[2];
}

function construtor(banco: BancoFalso, consulta: Consulta) {
  let registrada = false;
  const executar = () => {
    if (!registrada) {
      registrada = true;
      banco.consultas.push(consulta);
    }
    const r = banco.responder(consulta) ?? {};
    return {
      data: r.data ?? null,
      error: r.error ?? null,
      count: r.count ?? null,
    };
  };
  const proxy: unknown = new Proxy(
    {},
    {
      get(_alvo, nome: string) {
        if (nome === "then") {
          return (
            ok: (v: unknown) => unknown,
            falha?: (e: unknown) => unknown,
          ) => new Promise((resolve) => resolve(executar())).then(ok, falha);
        }
        return (...args: unknown[]) => {
          if (["insert", "update", "upsert", "delete"].includes(nome)) {
            consulta.acao = nome as Consulta["acao"];
            consulta.dados = args[0];
            if (args[1] !== undefined)
              consulta.filtros.push([`opcoes_${nome}`, args[1]]);
          } else {
            consulta.filtros.push([nome, ...args]);
          }
          return proxy;
        };
      },
    },
  );
  return proxy;
}

/**
 * Carrega a função e devolve o handler com o banco falso ligado. `importar` é o
 * `() => import("../index.ts")` do teste (o vite precisa do caminho literal).
 */
export async function carregarEdge(
  importar: () => Promise<unknown>,
  env: Record<string, string> = {},
): Promise<{ handler: Handler; banco: BancoFalso }> {
  const banco: BancoFalso = {
    usuario: { id: "usuario-1" },
    responder: () => undefined,
    consultas: [],
  };

  for (const [k, v] of Object.entries({ ...AMBIENTE, ...env }))
    vi.stubEnv(k, v);

  (globalThis as Record<string, unknown>).__supabaseFalso = (
    _url: string,
    chave: string,
    opcoes?: unknown,
  ) => ({
    from: (tabela: string) =>
      construtor(banco, { tabela, acao: "select", filtros: [], chave }),
    rpc: (rpc: string, args?: unknown) =>
      construtor(banco, { rpc, acao: "rpc", dados: args, filtros: [], chave }),
    auth: {
      getUser: async () => {
        // E503: o cliente anon manda o JWT do chamador em `global.headers`.
        // Com `usuarioPorToken` definido, o token é que decide; sem ele, a
        // resposta é a do `banco.usuario` (testes anteriores a E503).
        if (!banco.usuarioPorToken) {
          return { data: { user: banco.usuario }, error: banco.usuario ? null : { message: "invalid" } };
        }
        const h = (
          opcoes as { global?: { headers?: Record<string, string> } } | undefined
        )?.global?.headers;
        let bruto: string | undefined;
        if (h) {
          for (const [k, v] of Object.entries(h)) {
            if (k.toLowerCase() === "authorization") bruto = v;
          }
        }
        const usuario = bruto ? (banco.usuarioPorToken[bruto] ?? null) : banco.usuario;
        return { data: { user: usuario }, error: usuario ? null : { message: "invalid" } };
      },
    },
  });

  let handler: Handler | undefined;
  (
    globalThis as unknown as { Deno: { serve: (h: Handler) => void } }
  ).Deno.serve = (h) => {
    handler = h;
  };
  // Estado de módulo (constantes lidas do ambiente, contadores) volta ao zero.
  vi.resetModules();
  await importar();
  if (!handler) throw new Error("a função não chamou Deno.serve");
  return { handler, banco };
}

/** POST JSON autenticado. */
export function pedido(
  corpo?: unknown,
  cabecalhos: Record<string, string> = {
    Authorization: "Bearer jwt-do-usuario",
  },
): Request {
  return new Request("https://projeto.teste/functions/v1/x", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecalhos },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
}

/** POST vindo do cron (chave de serviço). */
export function pedidoDoCron(corpo?: unknown): Request {
  return pedido(corpo, {
    Authorization: `Bearer ${AMBIENTE.SUPABASE_SERVICE_ROLE_KEY}`,
  });
}

// Entra no lugar do supabase-js (ver alias do projeto "edge" no vitest.config.ts)
// para que o teste execute o `index.ts` de verdade, sem rede nem banco. Quem
// decide o que cada consulta devolve é o teste, por `_shims/edge.ts`.
type Fabrica = (url: string, chave: string, opcoes?: unknown) => unknown;

/**
 * Cabeçalho `Authorization` que o cliente declarou em `global.headers` ao ser
 * criado (`createClient(url, chave, { global: { headers: { Authorization } } })`).
 * Os clientes "anon" das functions mandam o JWT do chamador por aqui.
 */
function cabecalhosGlobais(opcoes: unknown): Record<string, string> {
  const g = (opcoes as { global?: { headers?: Record<string, string> } } | undefined)?.global?.headers;
  const out: Record<string, string> = {};
  if (!g) return out;
  for (const [k, v] of Object.entries(g)) out[k.toLowerCase()] = String(v);
  return out;
}

export function createClient(
  url: string,
  chave: string,
  opcoes?: unknown,
): unknown {
  const fabrica = (globalThis as { __supabaseFalso?: Fabrica }).__supabaseFalso;
  if (!fabrica)
    throw new Error(
      "teste sem supabase falso: use carregarEdge() de _shims/edge.ts",
    );
  const cliente = fabrica(url, chave, opcoes) as Record<string, any>;
  const auth = cliente?.auth as { getUser?: () => Promise<unknown> } | undefined;
  if (auth && typeof auth.getUser === "function") {
    const h = cabecalhosGlobais(opcoes);
    const original = auth.getUser.bind(auth);
    auth.getUser = () => {
      // Cliente sem Authorization (service_role) usa a visão dele, como antes.
      if (h.authorization === undefined) return original();
      return original();
    };
  }
  return cliente;
}

export class SupabaseClient {}

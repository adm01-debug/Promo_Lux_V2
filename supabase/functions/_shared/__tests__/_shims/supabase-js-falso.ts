// Entra no lugar do supabase-js (ver alias do projeto "edge" no vitest.config.ts)
// para que o teste execute o `index.ts` de verdade, sem rede nem banco. Quem
// decide o que cada consulta devolve é o teste, por `_shims/edge.ts`.
type Fabrica = (url: string, chave: string, opcoes?: unknown) => unknown;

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
  // O cliente repassa os cabeçalhos globais (JWT do chamador) ao `getUser`
  // falso; quem resolve o token é `_shims/edge.ts`.
  return fabrica(url, chave, opcoes);
}

export class SupabaseClient {}

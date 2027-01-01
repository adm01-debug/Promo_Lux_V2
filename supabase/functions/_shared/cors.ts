// Cabeçalho de origem das edge functions (etapa 178 de docs/qa/04-PLANO.md,
// achado G23-4).
//
// Problema que este módulo resolve: 16 funções importavam `corsHeaders` de
// `npm:@supabase/supabase-js@2.49.4/cors` — um subcaminho **não essencial** da
// biblioteca, preso só na linha principal (`@2`). Qualquer publicação futura
// que remova esse subcaminho derruba as 16 ao mesmo tempo, e a falha só aparece
// no momento de iniciar a função: não há typecheck que pegue.
//
// A etapa dava duas saídas — fixar a versão exata ou escrever o cabeçalho à
// mão. Esta é a segunda, que a própria etapa chama de mais robusta: o conteúdo
// é literalmente três cabeçalhos constantes (confira em
// `node_modules/@supabase/supabase-js/src/cors.ts`), então a dependência
// externa não paga por si. Com este arquivo, zero funções dependem de versão
// flutuante para montar CORS.
//
// Manutenção: a lista de cabeçalhos tem de acompanhar o que o SDK envia. Se uma
// versão nova do `supabase-js` passar a mandar um cabeçalho novo, o pré-vôo
// (preflight) falha até ele entrar em `CABECALHOS_SDK` aqui. A referência é o
// arquivo citado acima, dentro de `node_modules`.

/**
 * Cabeçalhos que os clientes Supabase enviam e que precisam estar liberados no
 * pré-vôo. Espelha `SUPABASE_HEADERS` do SDK (v2.119.2).
 *
 * - `authorization`  — token da sessão
 * - `x-client-info`  — versão da biblioteca
 * - `apikey`         — chave pública do projeto
 * - `content-type`   — padrão HTTP
 * - `x-retry-count`  — número da tentativa, mandado pelo postgrest-js
 * - `traceparent` / `tracestate` / `baggage` — contexto de rastreamento (W3C).
 *   `traceparent` vai em TODA chamada da tela (`src/lib/tracingBrowser.ts`):
 *   funcao que nao o libera fica inacessivel pelo navegador.
 *
 * Funcao que restringe metodos ou aceita cabecalho extra mantem a propria
 * resposta CORS, mas monta a lista a partir desta constante.
 */
export const CABECALHOS_SDK = [
  "authorization",
  "x-client-info",
  "apikey",
  "content-type",
  "x-retry-count",
  "traceparent",
  "tracestate",
  "baggage",
  // E503: marca de tráfego de teste (`x-test: 1`). O navegador só a envia se
  // estiver liberada aqui — e a marca NUNCA dispensa login, permissão ou validação.
  "x-test",
].join(", ");

/** Métodos que os clientes Supabase usam. Espelha `SUPABASE_METHODS` do SDK. */
const METODOS_SDK = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"].join(", ");

export type CorsHeaders = Record<string, string>;

/**
 * Mesmos valores que `npm:@supabase/supabase-js@2.49.4/cors` devolvia, sem a
 * dependência de versão flutuante.
 *
 * ATENÇÃO (item 17 do mapa, 2026-12-06): este objeto devolve origem `*` e
 * nenhuma funcao do repositorio deve mais usa-lo. O caminho certo e
 * `corsPara(req)`, que devolve a origem exata. O objeto fica apenas como valor
 * base de `corsPara` e como referencia historica; `cors-origem-guarda.test.ts`
 * impede que uma funcao nova volte a mandar curinga.
 */
export const corsHeaders: CorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": CABECALHOS_SDK,
  "Access-Control-Allow-Methods": METODOS_SDK,
};

// --- Origem por requisicao (achado G23-1 / item 17 do mapa) ------------------
//
// O objeto `corsHeaders` acima devolve origem `*`. Funciona, mas qualquer site da
// internet pode chamar a funcao com o token do proprio usuario. `corsPara(req)`
// responde com a origem exata quando ela esta na lista e cai para a origem
// canonica quando nao esta — mesmo criterio ja usado por `health`, `lusha-*` e
// `oracle-*` antes de existir este modulo.
//
// Curinga continua sendo o comportamento de quem usa `corsHeaders` direto:
// migrar uma funcao e trocar a constante por `corsPara(req)`.

/** Origens legitimas do produto. Extra: `CORS_EXTRA_ORIGINS` (virgula). */
export const ORIGENS_PERMITIDAS: readonly string[] = [
  "https://promo-lux-v2.vercel.app",
  "http://localhost:8080",
  "http://localhost:8081",
  "http://localhost:8082",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:8082",
  "http://127.0.0.1:5173",
];

function extras(): string[] {
  try {
    return (Deno.env.get("CORS_EXTRA_ORIGINS") ?? "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

/** Origem da requisição, se estiver na lista; senão a origem canônica. */
export function origemPermitida(origin: string | null): string {
  const lista = [...ORIGENS_PERMITIDAS, ...extras()];
  return origin && lista.includes(origin) ? origin : ORIGENS_PERMITIDAS[0];
}

/**
 * Cabeçalho CORS para esta requisição. `Vary: Origin` é obrigatório: sem ele um
 * cache intermediário devolve para o site B a resposta autorizada para o site A.
 */
export function corsPara(req: Request): CorsHeaders {
  return {
    ...corsHeaders,
    "Access-Control-Allow-Origin": origemPermitida(req.headers.get("Origin")),
    Vary: "Origin",
  };
}

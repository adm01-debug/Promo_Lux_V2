// Cabeçalho de origem das edge functions (etapa 178 de docs/qa/04-PLANO.md,
// achado G23-4).
//
// Problema que este módulo resolve: 16 funções importavam `corsHeaders` de
// `npm:@supabase/supabase-js@2/cors` — um subcaminho **não essencial** da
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
 * - `traceparent` / `tracestate` / `baggage` — contexto de rastreamento (W3C)
 */
const CABECALHOS_SDK = [
  "authorization",
  "x-client-info",
  "apikey",
  "content-type",
  "x-retry-count",
  "traceparent",
  "tracestate",
  "baggage",
].join(", ");

/** Métodos que os clientes Supabase usam. Espelha `SUPABASE_METHODS` do SDK. */
const METODOS_SDK = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"].join(", ");

export type CorsHeaders = Record<string, string>;

/**
 * Mesmos valores que `npm:@supabase/supabase-js@2/cors` devolvia, sem a
 * dependência de versão flutuante.
 *
 * Origem `*` é o que estava em uso nestas funções e continua valendo aqui:
 * nenhuma delas usa cookie nem `Access-Control-Allow-Credentials`, então o
 * curinga não autoriza requisição com credencial de navegador (achado G23-1,
 * "Nota de precisão"). Endurecer a origem é assunto da etapa 177, que trata as
 * funções com lista de origens permitidas.
 */
export const corsHeaders: CorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": CABECALHOS_SDK,
  "Access-Control-Allow-Methods": METODOS_SDK,
};

// Conferência da forma das respostas de provedor externo (etapa 176 de
// docs/qa/04-PLANO.md, achado G18-3).
//
// Problema que este módulo resolve: `payload.data as ApifyRun` e
// `json.result as T` são **conversão de tipo**, não validação — o TypeScript
// acredita e o código segue com `undefined` onde esperava um identificador. Se
// o fornecedor mudar o formato, nada acusa: o fluxo cai no caminho alternativo
// (o pago, no caso da busca de lugares) sem ninguém perceber.
//
// Aqui a resposta é conferida campo a campo e, quando não casa, a chamada falha
// com `RespostaInesperadaError` — explícito, como manda a etapa.
//
// O que vai para o log: só o RESUMO da resposta (tipo e nomes das chaves),
// nunca os valores. Resposta de fornecedor carrega e-mail, telefone e, em
// alguns casos, o token na própria estrutura; despejá-la no log trocaria um
// problema por outro.

/** Resposta do fornecedor fora do formato esperado. */
export class RespostaInesperadaError extends Error {
  readonly fornecedor: string;
  readonly operacao: string;
  readonly recebido: string;

  constructor(fornecedor: string, operacao: string, esperado: string, recebido: string) {
    super(`${fornecedor}/${operacao}: resposta fora do formato esperado (${esperado}); recebido ${recebido}`);
    this.name = "RespostaInesperadaError";
    this.fornecedor = fornecedor;
    this.operacao = operacao;
    this.recebido = recebido;
  }
}

/** Tipo e chaves de nível 1 — nunca os valores. */
export function resumoSeguro(valor: unknown, maxChaves = 20): string {
  if (valor === null) return "null";
  if (Array.isArray(valor)) return `array(${valor.length})`;
  const t = typeof valor;
  if (t !== "object") return t;
  const chaves = Object.keys(valor as Record<string, unknown>);
  const mostradas = chaves.slice(0, maxChaves);
  const sufixo = chaves.length > mostradas.length ? ", …" : "";
  return `object{${mostradas.join(", ")}${sufixo}}`;
}

/** Objeto não-nulo, ou erro. */
export function exigirObjeto(
  valor: unknown,
  fornecedor: string,
  operacao: string,
): Record<string, unknown> {
  if (valor === null || typeof valor !== "object" || Array.isArray(valor)) {
    throw new RespostaInesperadaError(fornecedor, operacao, "objeto", resumoSeguro(valor));
  }
  return valor as Record<string, unknown>;
}

/** Lista, ou erro. */
export function exigirLista(
  valor: unknown,
  fornecedor: string,
  operacao: string,
): unknown[] {
  if (!Array.isArray(valor)) {
    throw new RespostaInesperadaError(fornecedor, operacao, "lista", resumoSeguro(valor));
  }
  return valor;
}

/** Texto não vazio no campo `campo`, ou erro. */
export function exigirTexto(
  objeto: Record<string, unknown>,
  campo: string,
  fornecedor: string,
  operacao: string,
): string {
  const v = objeto[campo];
  if (typeof v !== "string" || v.trim() === "") {
    throw new RespostaInesperadaError(
      fornecedor,
      operacao,
      `campo "${campo}" com texto não vazio`,
      resumoSeguro(objeto),
    );
  }
  return v;
}

/** Texto não vazio em `campo`, ou `null` quando ausente — sem falhar. */
export function textoOpcional(
  objeto: Record<string, unknown>,
  campo: string,
): string | null {
  const v = objeto[campo];
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

/**
 * Exige que o valor esteja entre os aceitos. Diferente de `as`, um estado novo
 * do fornecedor (ex.: um status de execução que a biblioteca ainda não conhece)
 * para o fluxo em vez de virar `undefined` silencioso mais adiante.
 */
export function exigirUmDe<T extends string>(
  objeto: Record<string, unknown>,
  campo: string,
  aceitos: readonly T[],
  fornecedor: string,
  operacao: string,
): T {
  const v = objeto[campo];
  if (typeof v !== "string" || !(aceitos as readonly string[]).includes(v)) {
    throw new RespostaInesperadaError(
      fornecedor,
      operacao,
      `campo "${campo}" em [${aceitos.join(", ")}]`,
      resumoSeguro(objeto),
    );
  }
  return v as T;
}

/**
 * Exige que pelo menos um dos campos traga identificador utilizável, e devolve
 * o primeiro encontrado. É o caso da busca de lugares, em que
 * `data?.id ?? data?.ID ?? null` seguia com nulo e caía no caminho pago.
 */
export function exigirPrimeiroPresente(
  objeto: Record<string, unknown>,
  campos: readonly string[],
  fornecedor: string,
  operacao: string,
): string {
  for (const campo of campos) {
    const v = objeto[campo];
    if (typeof v === "string" && v.trim() !== "") return v;
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  throw new RespostaInesperadaError(
    fornecedor,
    operacao,
    `um dos campos [${campos.join(", ")}]`,
    resumoSeguro(objeto),
  );
}

/**
 * F4 — cohort analysis (gap do docs/auditoria-planejado/02-gaps-enterprise.md).
 *
 * Coorte = empresas criadas no mesmo mes. Para cada coorte contamos quantas
 * empresas distintas tiveram um evento (negocio criado) no mes 0, 1, 2... apos
 * a entrada. E a leitura que responde "o lead que entra em marco converte
 * melhor no primeiro mes ou no terceiro?", que nenhum dos graficos atuais diz.
 */

export interface EmpresaDaCoorte {
  id: string;
  created_at: string;
  /** E104: origem da empresa (`companies.source`). */
  source?: string | null;
}

export interface EventoDaCoorte {
  company_id: string | null;
  created_at: string;
}

/** E104 (G02-F4): evento que conta a conversão da coorte. */
export type EventoConversao = "aberto" | "ganho";

export interface LinhaDeCoorte {
  /** "YYYY-MM" do mes de entrada. */
  mes: string;
  /** Empresas criadas nesse mes. */
  tamanho: number;
  /** Empresas distintas com evento no mes N; indice = N meses apos a entrada. */
  conversoes: number[];
}

/** "YYYY-MM" a partir de um ISO; null quando a data e invalida. */
export const mesDaCoorte = (iso: string): string | null => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

/** Diferenca em meses inteiros (b - a), sem depender de dias. */
export const mesesDeDiferenca = (a: string, b: string): number | null => {
  const da = new Date(a);
  const db = new Date(b);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
  return (db.getUTCFullYear() - da.getUTCFullYear()) * 12 + (db.getUTCMonth() - da.getUTCMonth());
};

/**
 * Monta as linhas de coorte.
 * - `meses` limita quantas colunas (M0..M{meses-1}) aparecem.
 * - Evento com `company_id` nulo ou fora das empresas informadas e ignorado.
 * - Evento anterior a criacao da empresa (offset < 0) e ignorado — dado sujo.
 */
export const montarCoortes = (
  empresas: EmpresaDaCoorte[],
  eventos: EventoDaCoorte[],
  meses = 6,
  origem?: string | null,
): LinhaDeCoorte[] => {
  const porId = new Map<string, string>();
  for (const e of empresas) {
    if (!e?.id || !e.created_at) continue;
    // E104: quando o dono filtra por origem, só as empresas daquela origem
    // entram no denominador — senão o percentual mistura coortes diferentes.
    if (origem !== undefined && origem !== null && (e.source ?? null) !== origem) continue;
    porId.set(e.id, e.created_at);
  }

  const linhas = new Map<string, { tamanho: number; conjuntos: Set<string>[] }>();
  for (const [, criadaEm] of porId) {
    const mes = mesDaCoorte(criadaEm);
    if (!mes) continue;
    const atual = linhas.get(mes) ?? { tamanho: 0, conjuntos: Array.from({ length: meses }, () => new Set<string>()) };
    atual.tamanho += 1;
    linhas.set(mes, atual);
  }

  for (const ev of eventos) {
    if (!ev?.company_id || !ev.created_at) continue;
    const criadaEm = porId.get(ev.company_id);
    if (!criadaEm) continue;
    const mes = mesDaCoorte(criadaEm);
    if (!mes) continue;
    const offset = mesesDeDiferenca(criadaEm, ev.created_at);
    if (offset === null || offset < 0 || offset >= meses) continue;
    const linha = linhas.get(mes);
    if (!linha) continue;
    linha.conjuntos[offset].add(ev.company_id);
  }

  return Array.from(linhas.entries())
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([mes, { tamanho, conjuntos }]) => ({
      mes,
      tamanho,
      conversoes: conjuntos.map((c) => c.size),
    }));
};

/** E104: rótulo curto do evento da coorte. */
export const rotuloDoEvento = (evento: EventoConversao): string =>
  evento === "ganho" ? "negócio ganho" : "negócio aberto";

/** Percentual (0-100) arredondado de uma celula; null quando a coorte esta vazia. */
export const percentualDaCelula = (linha: LinhaDeCoorte, indice: number): number | null => {
  if (linha.tamanho <= 0) return null;
  const valor = linha.conversoes[indice];
  if (valor === undefined) return null;
  return Math.round((valor / linha.tamanho) * 100);
};

/** "2026-03" -> "mar/26" */
export const rotuloDoMes = (mes: string): string => {
  const [ano, m] = mes.split("-");
  const nomes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const nome = nomes[Number(m) - 1] ?? m;
  return `${nome}/${ano?.slice(2) ?? ""}`;
};

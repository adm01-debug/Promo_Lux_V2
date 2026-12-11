/**
 * Data de inicio da campanha: o valor do `<input type="date">` e "AAAA-MM-DD"
 * no fuso do navegador, e o banco guarda `timestamp with time zone`. Converter
 * ao meio-dia UTC evita que a campanha "comece" no dia anterior em fuso
 * negativo - o navegador do usuario no Brasil (UTC-3) mostraria a data certa,
 * mas o disparo as 00:00Z ainda seria o dia anterior.
 */
export function dataDeInicioParaIso(valor: string): string | null {
  const limpo = valor.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return null;
  const d = new Date(`${limpo}T12:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return null;
  // Rejeita data impossivel (ex.: 2026-02-31), que o Date normaliza em silencio.
  if (d.toISOString().slice(0, 10) !== limpo) return null;
  return d.toISOString();
}

/** `AAAA-MM-DD` para preencher o campo de edicao a partir do banco. */
export function dataDeInicioParaCampo(startDate: string | null | undefined): string {
  if (!startDate) return "";
  const d = new Date(startDate);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export type SituacaoDeInicio = "sem-data" | "agendada" | "iniciada";

export function situacaoDeInicio(startDate: string | null | undefined, agora: Date = new Date()): SituacaoDeInicio {
  if (!startDate) return "sem-data";
  const d = new Date(startDate);
  if (Number.isNaN(d.getTime())) return "sem-data";
  return d.getTime() > agora.getTime() ? "agendada" : "iniciada";
}

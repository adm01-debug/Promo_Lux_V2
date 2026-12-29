import { mergeCurrencyTotals, parseCurrencyTotals } from "@/lib/money";
import type { LeaderboardRow } from "@/hooks/useLeaderboard";

/**
 * Agrega as linhas mensais de `org_leaderboard` dos ultimos N meses por membro
 * (A-125). `agora` so existe para o teste fixar a data.
 */
export function agregarPorMembro(
  rows: LeaderboardRow[],
  months: number,
  agora: Date = new Date(),
): LeaderboardRow[] {
  const cutoff = new Date(agora);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - (months - 1));
  cutoff.setUTCDate(1);
  const cutoffIso = cutoff.toISOString().slice(0, 10);

  const acc = new Map<string, LeaderboardRow>();
  for (const r of rows) {
    if (r.month_start < cutoffIso) continue;
    const byCurrency = parseCurrencyTotals(r.won_value_by_currency);
    const prev = acc.get(r.user_id);
    if (!prev) {
      acc.set(r.user_id, { ...r, won_value_by_currency: byCurrency });
    } else {
      prev.won_deals += Number(r.won_deals);
      prev.won_value += Number(r.won_value);
      prev.activities += Number(r.activities);
      prev.new_companies += Number(r.new_companies);
      prev.won_value_by_currency = mergeCurrencyTotals(
        prev.won_value_by_currency ?? [],
        byCurrency,
      );
      if (r.full_name) prev.full_name = r.full_name;
    }
  }
  return Array.from(acc.values());
}

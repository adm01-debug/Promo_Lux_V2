// Extraido do CompanyDetailModal (N15 do ADR 021): a forca do sinal chega do
// banco em pt-BR ou en-US; o rotulo e a cor nunca dependem do texto cru.
export type Forca = "high" | "medium" | "low";

export const strengthColors: Record<string, string> = {
  high: "bg-success/20 text-success border-success/30",
  medium: "bg-primary/20 text-primary border-primary/30",
  low: "bg-muted text-muted-foreground",
};

export const normalizeStrength = (s: string | null | undefined): Forca => {
  const v = (s ?? "").toLowerCase();
  if (["high", "alta", "forte", "hot"].includes(v)) return "high";
  if (["low", "baixa", "fraca", "cold"].includes(v)) return "low";
  return "medium";
};

export const strengthLabel = (s: Forca) =>
  s === "high" ? "🔥 Alta" : s === "medium" ? "Média" : "Baixa";

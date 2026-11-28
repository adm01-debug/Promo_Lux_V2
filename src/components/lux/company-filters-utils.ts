export type ScoreRange = "all" | "90+" | "75-89" | "60-74" | "<60";

/**
 * Nota mínima de "lead qualificado" — fonte única do front (etapa 099).
 * Antes deste módulo o número estava solto em três lugares e divergia
 * (`>= 60` no desempenho semanal e no mapa, `>= 75` na tabela de automações).
 * O lado do banco continua com o número escrito nas funções SQL; alinhar os
 * dois exige migration e é a segunda metade da etapa 099.
 */
export const QUALIFIED_SCORE_THRESHOLD = 60;

/** `true` quando a empresa atinge a nota mínima de lead qualificado. */
export const isQualifiedScore = (score: number | null | undefined): boolean =>
  (score ?? 0) >= QUALIFIED_SCORE_THRESHOLD;

/** Pontuação no formato "NN/100", usada nos balões do mapa. */
export const formatScore = (score: number | null | undefined): string =>
  `${score ?? 0}/100`;

export interface FacetItem {
  value: string;
  label: string;
  count: number;
}

export const getScoreRange = (score: number): ScoreRange => {
  if (score >= 90) return "90+";
  if (score >= 75) return "75-89";
  if (score >= 60) return "60-74";
  return "<60";
};

export const getCity = (location: string) => location.split(",")[0].trim();

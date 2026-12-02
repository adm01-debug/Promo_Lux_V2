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

/**
 * Fonte unica de classificacao por nota. As faixas acima sao os limites; aqui
 * moram o rotulo e as classes de cor, para que lista, detalhe e filtros nao
 * divirjam. As variantes de cor existem porque cada tela desenha o mesmo nivel
 * com um contorno diferente ("ring" na tabela, "border" no detalhe, nada na
 * linha compacta); a classificacao em si (qual nivel a nota recebe) e unica.
 */
export type ScoreTier = "excelente" | "bom" | "regular" | "baixo";

export const SCORE_TIER_LABEL: Record<ScoreTier, string> = {
  excelente: "Excelente",
  bom: "Bom",
  regular: "Regular",
  baixo: "Baixo",
};

const TIER_TEXT: Record<ScoreTier, string> = {
  excelente: "text-success",
  bom: "text-primary",
  regular: "text-warning",
  baixo: "text-destructive",
};

// A tabela virtualizada pinta a faixa mais baixa de cinza em vez de vermelho.
// Nao e divergencia de classificacao: e o mesmo nivel "baixo" com outra cor.
const TIER_TEXT_NEUTRO_BAIXO: Record<ScoreTier, string> = {
  ...TIER_TEXT,
  baixo: "text-muted-foreground",
};

const TIER_FUNDO_PADRAO: Record<ScoreTier, string> = {
  excelente: "bg-success/10 border-success/30",
  bom: "bg-primary/10 border-primary/30",
  regular: "bg-warning/10 border-warning/30",
  baixo: "bg-destructive/10 border-destructive/30",
};

const TIER_FUNDO_ANEL: Record<ScoreTier, string> = {
  excelente: "bg-success/10 ring-success/20",
  bom: "bg-primary/10 ring-primary/20",
  regular: "bg-warning/10 ring-warning/20",
  baixo: "bg-muted/10 ring-muted/20",
};

const TIER_FUNDO_SIMPLES: Record<ScoreTier, string> = {
  excelente: "bg-success/10",
  bom: "bg-primary/10",
  regular: "bg-warning/10",
  baixo: "bg-destructive/10",
};

const TIER_BRILHO: Record<ScoreTier, string> = {
  excelente: "group-hover:shadow-[0_0_12px_hsl(var(--success)/0.3)]",
  bom: "group-hover:shadow-[0_0_12px_hsl(var(--primary)/0.3)]",
  regular: "",
  baixo: "",
};

/** Nivel de uma nota. Unica funcao que decide a classificacao. */
export const getScoreTier = (score: number): ScoreTier => {
  const faixa = getScoreRange(score);
  switch (faixa) {
    case "90+":
      return "excelente";
    case "75-89":
      return "bom";
    case "60-74":
      return "regular";
    default:
      return "baixo";
  }
};

export const getScoreTierLabel = (score: number): string =>
  SCORE_TIER_LABEL[getScoreTier(score)];

export type ScoreStyleVariant = "padrao" | "anel" | "simples";

export const getScoreTextClass = (
  score: number,
  variant: ScoreStyleVariant = "padrao",
): string =>
  variant === "anel"
    ? TIER_TEXT_NEUTRO_BAIXO[getScoreTier(score)]
    : TIER_TEXT[getScoreTier(score)];

export const getScoreBgClass = (
  score: number,
  variant: ScoreStyleVariant = "padrao",
): string => {
  const tier = getScoreTier(score);
  if (variant === "anel") return TIER_FUNDO_ANEL[tier];
  if (variant === "simples") return TIER_FUNDO_SIMPLES[tier];
  return TIER_FUNDO_PADRAO[tier];
};

export const getScoreGlowClass = (score: number): string =>
  TIER_BRILHO[getScoreTier(score)];

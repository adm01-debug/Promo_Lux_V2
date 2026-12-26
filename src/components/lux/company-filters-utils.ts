export type ScoreRange = "all" | "90+" | "75-89" | "60-74" | "<60";

/**
 * Nota mínima de "lead qualificado" — fonte única do front (etapa 099).
 * Antes deste módulo o número estava solto em três lugares e divergia
 * (`>= 60` no desempenho semanal e no mapa, `>= 75` na tabela de automações).
 * O lado do banco foi alinhado em `20261212130000_qualificado_60_no_dashboard.sql`
 * (`get_dashboard_stats`); era o único ponto em SQL que ainda usava 75.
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

/**
 * Item 29: estagio do ciclo de vida do lead. Espelha o CHECK de
 * `companies.lifecycle_stage` (migration 20261206180000). O estagio e derivado
 * pelo banco a partir dos fatos ja gravados — score, resposta de campanha e
 * negocio fechado —, entao a tela so le e filtra; nunca escreve o estagio.
 */
export type LifecycleStage =
  "lead" | "mql" | "sql" | "oportunidade" | "cliente" | "churn";

export const LIFECYCLE_STAGES: { value: LifecycleStage; label: string }[] = [
  { value: "lead", label: "Lead" },
  { value: "mql", label: "MQL" },
  { value: "sql", label: "SQL" },
  { value: "oportunidade", label: "Oportunidade" },
  { value: "cliente", label: "Cliente" },
  { value: "churn", label: "Churn" },
];

/** Rotulo de exibicao; valor desconhecido/ausente cai em "Lead". */
export const lifecycleLabel = (value: string | null | undefined): string =>
  LIFECYCLE_STAGES.find((s) => s.value === value)?.label ?? "Lead";

/** Classes Tailwind do selo de estagio (mesma paleta em lista e detalhe). */
export const lifecycleBadgeClass = (
  value: string | null | undefined,
): string => {
  switch (value) {
    case "mql":
      return "bg-info/10 text-info border-info/30";
    case "sql":
      return "bg-primary/10 text-primary border-primary/30";
    case "oportunidade":
      return "bg-warning/10 text-warning border-warning/30";
    case "cliente":
      return "bg-success/10 text-success border-success/30";
    case "churn":
      return "bg-destructive/10 text-destructive border-destructive/30";
    default:
      return "bg-muted text-muted-foreground";
  }
};

export const getCity = (location: string) => location.split(",")[0].trim();

/**
 * E101 (G02-D8): `true` quando a empresa nao tem CNPJ utilizavel — nulo, vazio
 * ou com menos de 14 digitos. E essa a condicao que a rotina de enriquecimento
 * usa para reenfileirar (`cnpj_enrich_queue`), entao a tela e o banco precisam
 * concordar sobre quem "esta sem CNPJ".
 */
export const semDigitosCnpj = (cnpj: string | null | undefined): boolean =>
  (cnpj ?? "").replace(/\D/g, "").length !== 14;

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

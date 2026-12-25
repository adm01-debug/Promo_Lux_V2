import { Activity, Zap, Building2, TrendingUp, TrendingDown, ArrowUpRight, DollarSign } from "lucide-react";
import { motion, useMotionValue, animate } from "framer-motion";
import { useDashboardStats } from "@/hooks/useDashboardData";
import { useDashboardSparklines } from "@/hooks/useDashboardSparklines";
import { cn } from "@/lib/utils";
import { formatCurrencyTotals, formatMoney } from "@/lib/money";
import { useEffect, useRef, useMemo, memo } from "react";

/* ── Animated number counter ── */
const AnimatedNumber = ({ value, duration = 1.2 }: { value: number; duration?: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const motionVal = useMotionValue(0);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration,
      ease: "easeOut",
      onUpdate: (latest) => {
        if (ref.current) ref.current.textContent = Math.round(latest).toLocaleString("pt-BR");
      },
    });
    return () => controls.stop();
  }, [value, duration, motionVal]);

  return <span ref={ref}>0</span>;
};

/* ── Mini sparkline SVG ── */
const Sparkline = ({ data, color, className }: { data: number[]; color: string; className?: string }) => {
  const width = 80;
  const height = 28;
  const padding = 2;

  const path = useMemo(() => {
    if (data.length < 2) return "";
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;
    const stepX = (width - padding * 2) / (data.length - 1);

    return data
      .map((v, i) => {
        const x = padding + i * stepX;
        const y = height - padding - ((v - min) / range) * (height - padding * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [data]);

  const areaPath = useMemo(() => {
    if (data.length < 2) return "";
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;
    const stepX = (width - padding * 2) / (data.length - 1);

    const points = data.map((v, i) => {
      const x = padding + i * stepX;
      const y = height - padding - ((v - min) / range) * (height - padding * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return `M${points[0]} ${points.slice(1).map((p) => `L${p}`).join(" ")} L${(padding + (data.length - 1) * stepX).toFixed(1)},${height} L${padding},${height} Z`;
  }, [data]);

  if (data.length < 2) return null;

  return (
    <svg width={width} height={height} className={cn("overflow-visible", className)} aria-hidden="true" data-testid="sparkline">
      <defs>
        <linearGradient id={`spark-fill-${color.replace(/[^a-z0-9]/gi, "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path
        d={areaPath}
        fill={`url(#spark-fill-${color.replace(/[^a-z0-9]/gi, "")})`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.5 }}
      />
      <motion.path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
      />
      {/* Dot on last point */}
      {data.length >= 2 && (() => {
        const max = Math.max(...data, 1);
        const min = Math.min(...data, 0);
        const range = max - min || 1;
        const stepX = (width - padding * 2) / (data.length - 1);
        const lastVal = data[data.length - 1];
        const cx = padding + (data.length - 1) * stepX;
        const cy = height - padding - ((lastVal - min) / range) * (height - padding * 2);
        return (
          <motion.circle
            cx={cx}
            cy={cy}
            r={2.5}
            fill={color}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.4, type: "spring", stiffness: 300 }}
          />
        );
      })()}
    </svg>
  );
};

/**
 * A-088: a onda inventada (`generateSparkData`, com `Math.sin` sobre o número
 * atual) saiu daqui. A série agora vem do banco (`useDashboardSparklines`), e o
 * cartão sem histórico real fica sem gráfico — ver o comentário da RPC
 * `dashboard_sparklines`.
 *
 * Série curta demais não vira gráfico: duas datas só ligam dois pontos e
 * sugerem tendência onde não há.
 */
const serieUtil = (serie: number[] | undefined): number[] | undefined =>
  serie && serie.length >= 3 ? serie : undefined;

interface StatCardProps {
  title: string;
  value: string | number;
  rawNumber?: number;
  subtitle: string;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  progress?: number;
  onClick?: () => void;
  featured?: boolean;
  suffix?: string;
  sparkData?: number[];
  sparkColor?: string;
}

const CARD_STYLES: Record<string, string> = {
  "Workflows Ativos": "border-primary/20",
  "Total de Empresas": "border-primary/40 shadow-[0_0_24px_-6px_hsl(var(--primary)/0.2)]",
  "Receita em Pipeline": "border-success/20",
  "Taxa de Conversão": "border-info/20",
};

const ICON_BG: Record<string, string> = {
  "Workflows Ativos": "bg-primary/10 text-primary-text",
  "Total de Empresas": "bg-primary/10 text-primary",
  "Receita em Pipeline": "bg-success/10 text-success-text",
  "Taxa de Conversão": "bg-info/10 text-info-text",
};

// E049: a linha do sparkline segue a pele escolhida; antes eram 4 cores
// escritas a mao que ficavam iguais no tema claro e no escuro.
const SPARK_COLORS: Record<string, string> = {
  "Workflows Ativos": "hsl(var(--categoria-2))",
  "Total de Empresas": "hsl(var(--primary))",
  "Receita em Pipeline": "hsl(var(--categoria-3))",
  "Taxa de Conversão": "hsl(var(--categoria-1))",
};

const StatCard = ({ title, value, rawNumber, subtitle, icon, trend, trendUp = true, progress, onClick, featured, suffix, sparkData, sparkColor }: StatCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{
      y: -6,
      scale: 1.02,
      boxShadow: "0 20px 40px -12px rgba(0,0,0,0.3)",
      transition: { duration: 0.25, ease: "easeOut" },
    }}
    whileTap={{ scale: 0.97 }}
    onClick={onClick}
    onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    aria-label={`${title}: ${rawNumber !== undefined ? rawNumber : value}${suffix ?? ""}. ${subtitle}`}
    className={cn(
      "glass rounded-xl p-5 group transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 relative overflow-hidden",
      onClick && "cursor-pointer",
      featured && "breathe-glow",
      CARD_STYLES[title] || "hover:glow-primary"
    )}
  >
    {/* Hover glow overlay */}
    <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-transparent via-transparent to-primary/5 pointer-events-none" />

    <div className="flex items-start justify-between mb-3 relative z-10">
      <span className={cn(
        "text-xs uppercase tracking-widest",
        featured ? "text-primary font-semibold" : "text-muted-foreground"
      )}>{title}</span>
      <motion.div
        whileHover={{ rotate: 8, scale: 1.1 }}
        transition={{ type: "spring", stiffness: 300 }}
        className={cn(
          "h-9 w-9 rounded-lg flex items-center justify-center transition-colors",
          ICON_BG[title] || "bg-primary/10 text-primary"
        )}
      >
        {icon}
      </motion.div>
    </div>

    <div className="flex items-end justify-between relative z-10">
      <div>
        <p className={cn(
          "font-bold text-foreground tracking-tight font-mono",
          featured ? "text-4xl" : "text-3xl"
        )}>
          {rawNumber !== undefined ? (
            <><AnimatedNumber value={rawNumber} />{suffix ?? ""}</>
          ) : value}
        </p>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-muted-foreground text-sm">{subtitle}</span>
          {trend && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 }}
              className={cn("text-xs font-medium flex items-center gap-0.5", trendUp ? "text-success" : "text-destructive")}
            >
              {trendUp ? <ArrowUpRight className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {trend}
            </motion.span>
          )}
        </div>
      </div>

      {/* Sparkline */}
      {sparkData && sparkColor && (
        <div className="opacity-60 group-hover:opacity-100 transition-opacity duration-300">
          <Sparkline data={sparkData} color={sparkColor} />
        </div>
      )}
    </div>

    {progress !== undefined && (
      <div className="mt-3 h-1.5 bg-secondary/50 rounded-full overflow-hidden relative z-10">
        <motion.div
          className={cn(
            "h-full rounded-full",
            title === "Receita em Pipeline" ? "bg-success" : title === "Taxa de Conversão" ? "bg-info" : "bg-primary"
          )}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1.2, delay: 0.4, ease: "easeOut" }}
        />
      </div>
    )}
  </motion.div>
);

const StatSkeleton = () => (
  <div className="glass rounded-xl p-5 space-y-3">
    <div className="flex items-start justify-between">
      <div className="skeleton-shimmer h-3 w-24 rounded" />
      <div className="skeleton-shimmer h-9 w-9 rounded-lg" />
    </div>
    <div className="skeleton-shimmer h-8 w-16 rounded" />
    <div className="skeleton-shimmer h-3 w-32 rounded" />
    <div className="skeleton-shimmer h-1.5 w-full rounded-full mt-1" />
  </div>
);

interface StatsGridProps {
  onNavigate?: (view: string) => void;
}

/**
 * Receita em pipeline com o rótulo da moeda real. A RPC devolve a quebra por
 * moeda; sem ela (RPC antiga) o total é apresentado em reais como antes.
 */
function receitaPipeline(s: { dealsValue: number; dealsValueByCurrency?: { currency: string; total: number }[] }) {
  const totais = s.dealsValueByCurrency;
  if (totais && totais.length > 0) return formatCurrencyTotals(totais);
  return formatMoney(s.dealsValue, "BRL");
}

export const StatsGrid = memo(({ onNavigate }: StatsGridProps) => {
  const { data, isLoading } = useDashboardStats();
  const { series } = useDashboardSparklines();

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)}
      </div>
    );
  }

  const s = data;
  const matchRate = s.totalCompanies > 0 ? Math.round((s.enrichedCompanies / s.totalCompanies) * 100) : 0;
  
  const stats: StatCardProps[] = [
    {
      title: "Total de Empresas",
      value: s.totalCompanies.toLocaleString("pt-BR"),
      rawNumber: s.totalCompanies,
      subtitle: `${s.enrichedCompanies} enriquecidas`,
      icon: <Building2 className="h-5 w-5" />,
      featured: true,
      trend: s.totalCompanies > 0 ? `${matchRate}% enr.` : undefined,
      trendUp: true,
      onClick: () => onNavigate?.("companies"),
      sparkData: serieUtil(series?.companies),
      sparkColor: SPARK_COLORS["Total de Empresas"],
    },
    {
      title: "Receita em Pipeline",
      value: receitaPipeline(s),
      subtitle: `${s.totalDeals} negócios ativos`,
      icon: <DollarSign className="h-5 w-5" />,
      trend: s.totalDeals > 0 ? `${s.totalDeals} deals` : undefined,
      trendUp: true,
      onClick: () => onNavigate?.("deals"),
      // Sem gráfico: o banco não guarda o valor do pipeline dia a dia, e os
      // negócios podem estar em moedas diferentes (A-088).
      sparkColor: SPARK_COLORS["Receita em Pipeline"],
    },
    {
      title: "Taxa de Conversão",
      value: `${s.conversionRate}%`,
      rawNumber: s.conversionRate,
      suffix: "%",
      subtitle: "Qualificadas / Total",
      icon: <TrendingUp className="h-5 w-5" />,
      // A-088: "Em crescimento" aparecia até com conversão zero.
      // E045: "Em crescimento" era um texto fixo para qualquer conversao
      // entre 0 e 15%, e ainda vinha com a seta para baixo. O rotulo agora
      // descreve a faixa, sem afirmar uma tendencia que nao foi medida.
      trend:
        s.conversionRate >= 15
          ? "Excelente"
          : s.conversionRate > 0
            ? "Abaixo de 15%"
            : "Sem conversão",
      trendUp: s.conversionRate >= 15,
      progress: s.conversionRate,
      onClick: () => onNavigate?.("analytics"),
      // Sem gráfico: a qualificação de hoje não vale para os dias passados.
      sparkColor: SPARK_COLORS["Taxa de Conversão"],
    },
    {
      title: "Workflows Ativos",
      value: s.activeWorkflows,
      rawNumber: s.activeWorkflows,
      subtitle: `${s.runningWorkflows} em execução`,
      icon: <Zap className="h-5 w-5" />,
      // E045: o "+N" parecia crescimento. O subtitulo ja diz quantas execucoes
      // estao em andamento, entao o rotulo diz o que falta para ligar o resto.
      trend: s.activeWorkflows > s.runningWorkflows ? `${s.activeWorkflows - s.runningWorkflows} sem execução` : undefined,
      trendUp: true,
      onClick: () => onNavigate?.("workflows"),
      // Sem gráfico: não há histórico de ativação/desativação de fluxo.
      sparkColor: SPARK_COLORS["Workflows Ativos"],
    },
    {
      title: "Integrações",
      value: s.totalApiKeys + s.totalWebhooks,
      rawNumber: s.totalApiKeys + s.totalWebhooks,
      subtitle: `${s.totalApiKeys} chaves · ${s.totalWebhooks} hooks`,
      icon: <Activity className="h-5 w-5" />,
      // E045: sem chave nem webhook cadastrado nao existe API ativa.
      trend: s.totalApiKeys + s.totalWebhooks > 0 ? "API Ativa" : "Nenhuma integração",
      trendUp: s.totalApiKeys + s.totalWebhooks > 0,
      onClick: () => onNavigate?.("integrations"),
      sparkData: serieUtil(series?.integrations),
      sparkColor: "hsl(var(--muted-foreground))",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {stats.map((stat, i) => (
        <motion.div key={stat.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1, ease: "easeOut" }}>
          <StatCard {...stat} />
        </motion.div>
      ))}
    </div>
  );
});

import { ArrowDown, Database, Filter, CheckCircle2 } from "lucide-react";
import { motion, useMotionValue, animate, useInView } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_FUNNEL } from "@/lib/demoData";
import { useEffect, useRef } from "react";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

/* Animated number counter */
const FunnelCounter = ({ value }: { value: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLSpanElement>(null);
  const isInView = useInView(containerRef, { once: true });
  const motionVal = useMotionValue(0);

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(motionVal, value, {
      duration: 1,
      ease: "easeOut",
      onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString("pt-BR"); },
    });
    return () => controls.stop();
  }, [value, isInView, motionVal]);

  return <span ref={containerRef}><span ref={ref}>0</span></span>;
};

export const EnrichmentFunnel = () => {
  const { isDemoMode } = useDemo();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["enrichment-funnel", isDemoMode],
    queryFn: isDemoMode
      ? () => DEMO_FUNNEL
      : async () => {
          // 1 scan atômico via RPC — substitui 4 count=exact paralelos.
          const { data, error } = await supabase.rpc("enrichment_funnel_counts");
          if (error) throw error;
          const row = Array.isArray(data) ? data[0] : data;
          return {
            total: Number(row?.total ?? 0),
            enriched: Number(row?.enriched ?? 0),
            highScore: Number(row?.high_score ?? 0),
            qualified: Number(row?.qualified ?? 0),
          };
        },
    staleTime: isDemoMode ? Infinity : 15_000,
  });

  if (error) {
    return (
      <div className="glass rounded-lg p-5">
        <DataError
          message={`Não foi possível carregar o funil de enriquecimento: ${traduzirErroTecnico((error as Error).message)}`}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="glass rounded-lg overflow-hidden">
        <div className="p-5 border-b border-border/50">
          <Skeleton className="h-4 w-40 mb-1" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="p-5 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-between"><Skeleton className="h-3 w-20" /><Skeleton className="h-4 w-12" /></div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const d = data!;
  const base = Math.max(d.total, 1);

  const stages = [
    { label: "Raspadas", value: d.total, icon: <Database className="h-4 w-4" />, color: "text-info-text", bg: "bg-info/10", bar: "from-info to-info", pct: 100 },
    { label: "Enriquecidas", value: d.enriched, icon: <Database className="h-4 w-4" />, color: "text-primary-text", bg: "bg-primary/10", bar: "from-primary to-primary", pct: Math.round((d.enriched / base) * 100) },
    { label: "Filtradas IPC", value: d.highScore, icon: <Filter className="h-4 w-4" />, color: "text-primary", bg: "bg-primary/10", bar: "from-primary to-accent", pct: Math.round((d.highScore / base) * 100) },
    { label: "Qualificadas", value: d.qualified, icon: <CheckCircle2 className="h-4 w-4" />, color: "text-success", bg: "bg-success/10", bar: "from-success to-success", pct: Math.round((d.qualified / base) * 100) },
  ];

  return (
    <div className="glass rounded-lg overflow-hidden">
      <div className="p-5 border-b border-border/50 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground text-sm">Funil de Enriquecimento</h3>
          <p className="text-xs text-muted-foreground">Pipeline waterfall</p>
        </div>
        {d.total > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 20 }}
            className="text-[9px] font-mono text-success bg-success/10 px-2.5 py-1 rounded-full font-medium"
          >
            {Math.round((d.qualified / base) * 100)}% conv.
          </motion.span>
        )}
      </div>
      <div className="p-5 space-y-3">
        {stages.map((stage, i) => (
          <motion.div key={stage.label} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <motion.div
                  whileHover={{ scale: 1.15, rotate: 6 }}
                  transition={{ type: "spring", stiffness: 400 }}
                  className={`h-6 w-6 rounded flex items-center justify-center ${stage.bg} ${stage.color}`}
                >
                  {stage.icon}
                </motion.div>
                <span className="text-xs font-medium text-foreground">{stage.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-foreground"><FunnelCounter value={stage.value} /></span>
                {i > 0 && (
                  <span className="text-[10px] text-muted-foreground bg-secondary/50 px-1.5 py-0.5 rounded-full">
                    {stage.pct}%
                  </span>
                )}
              </div>
            </div>
            <div className="h-2.5 bg-secondary/40 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${stage.bar} shadow-sm`}
                initial={{ width: 0 }}
                animate={{ width: `${stage.pct}%` }}
                transition={{ duration: 0.8, delay: 0.2 + i * 0.15, ease: "easeOut" }}
              />
            </div>
            {i < stages.length - 1 && (
              <div className="flex justify-center py-1.5">
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.15 }}
                >
                  <ArrowDown className="h-3 w-3 text-muted-foreground" />
                </motion.div>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

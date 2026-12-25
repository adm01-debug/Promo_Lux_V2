import { useState, useCallback, lazy, Suspense } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useDemo } from "@/contexts/demo-context";
import { StatsGrid } from "@/components/lux/StatsGrid";
import { AutomationsList } from "@/components/lux/AutomationsList";
import { CompanyTable } from "@/components/lux/CompanyTable";
import { ActivityFeed } from "@/components/lux/ActivityFeed";
import { EnrichmentFunnel } from "@/components/lux/EnrichmentFunnel";
import { EnrichmentCostPanel } from "@/components/lux/EnrichmentCostPanel";
import { QuickActions } from "@/components/lux/QuickActions";
import { motion } from "framer-motion";
import { TrendingUp, Calendar, Lock, Unlock, RotateCcw, GripVertical, CheckCircle2, AlertCircle, Eye, EyeOff, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWeeklyPerformance } from "@/hooks/useWeeklyPerformance";
import { useDashboardLayout } from "@/hooks/useDashboardLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { classeDeLargura, reordenarVisiveis, visiveis } from "@/lib/dashboard-layout";
import { Badge } from "@/components/ui/badge";

const PerformanceChart = lazy(() => import("@/components/lux/dashboard/PerformanceChart"));

type WidgetId =
  | "quick-actions"
  | "stats"
  | "chart"
  | "funnel-automations"
  | "companies-activity";

const DEFAULT_ORDER: WidgetId[] = [
  "quick-actions",
  "stats",
  "chart",
  "funnel-automations",
  "companies-activity",
];


interface DashboardViewProps {
  onNavigate?: (view: string) => void;
}

export const DashboardView = ({ onNavigate }: DashboardViewProps) => {
  const { user } = useAuth();
  const { isDemoMode } = useDemo();
  const { data: performanceData = [], isLoading: perfLoading, error: perfError } = useWeeklyPerformance();
  const [editing, setEditing] = useState(false);
  // Layout agora vive no banco por usuário (public.dashboard_layouts); o hook
  // mantém o localStorage como cache síncrono para não piscar no primeiro paint.
  const { order: widgetOrder, ocultos, larguras, saveOrder, resetOrder, toggleVisible, alternarLargura } =
    useDashboardLayout<WidgetId>(DEFAULT_ORDER);
  const widgetsVisiveis = visiveis(widgetOrder, ocultos);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const handleDragStart = useCallback((idx: number) => {
    setDragging(idx);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOver(idx);
  }, []);

  const handleDrop = useCallback((targetIdx: number) => {
    if (dragging === null || dragging === targetIdx) {
      setDragOver(null);
      setDragging(null);
      return;
    }
    saveOrder(reordenarVisiveis(widgetOrder, ocultos, dragging, targetIdx));
    setDragOver(null);
    setDragging(null);
  }, [dragging, widgetOrder, ocultos, saveOrder]);

  const widgets: Record<WidgetId, { title: string; content: React.ReactNode }> = {
    "quick-actions": {
      title: "Ações rápidas",
      content: <QuickActions onNavigate={(v) => onNavigate?.(v)} />,
    },
    stats: {
      title: "Indicadores",
      content: <StatsGrid onNavigate={onNavigate} />,
    },
    chart: {
      title: "Performance Semanal",
      content: (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 glass rounded-lg overflow-hidden flex flex-col">
            <div className="p-5 border-b border-border/50 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Performance Semanal
                </h3>
                <p className="text-xs text-muted-foreground">Empresas raspadas vs qualificadas (últimos 7 dias — dados reais)</p>
              </div>
            </div>
            <div className="p-5 flex-1 min-h-[260px]">
              {perfLoading ? (
                <Skeleton className="h-full w-full rounded-lg" />
              ) : perfError ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <p className="text-xs text-muted-foreground">
                    Não foi possível carregar o desempenho dos últimos 7 dias.
                  </p>
                  <p className="text-[10px] text-muted-foreground/70">
                    Os números ficam ocultos para não exibir zeros falsos.
                  </p>
                </div>
              ) : (
                <Suspense fallback={<Skeleton className="h-[220px] w-full rounded-lg" />}>
                  <PerformanceChart data={performanceData} />
                </Suspense>
              )}
            </div>
          </div>
          <div className="lg:col-span-1 space-y-6">
            <div className="glass rounded-lg p-5 border border-primary/20 bg-primary/5">
              <h4 className="text-[10px] uppercase tracking-wider text-primary font-bold mb-3">API Health</h4>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Endpoints</span>
                  <Badge variant="outline" className="text-[10px] border-success/30 text-success bg-success/5 gap-1">
                    <motion.span 
                      className="h-1 w-1 rounded-full bg-success"
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                    Operational
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Webhooks</span>
                  <Badge variant="outline" className="text-[10px] border-success/30 text-success bg-success/5 gap-1">
                    Operational
                  </Badge>
                </div>
                <div className="pt-2 border-t border-border/40">
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    API keys and Webhooks are active for your organization.
                  </p>
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="h-auto p-0 text-[10px] text-primary mt-1 hover:no-underline"
                    onClick={() => onNavigate?.("integrations")}
                  >
                    View Settings
                  </Button>
                </div>
              </div>
            </div>

            <div className="glass rounded-lg p-5">
              <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-3">Security</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded bg-secondary/50 flex items-center justify-center">
                    <Lock className="h-3 w-3 text-muted-foreground" />
                  </div>
                  <span className="text-[11px]">RLS Isolation active</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded bg-secondary/50 flex items-center justify-center">
                    <CheckCircle2 className="h-3 w-3 text-success" />
                  </div>
                  <span className="text-[11px]">SOC 2 Compliant Path</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    "funnel-automations": {
      title: "Funil & Automações",
      content: (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-1 space-y-6">
            <EnrichmentFunnel />
            <EnrichmentCostPanel />
          </div>
          <div className="xl:col-span-2">
            <AutomationsList onNavigate={onNavigate} />
          </div>
        </div>
      ),
    },
    "companies-activity": {
      title: "Empresas & Atividade",
      content: (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <CompanyTable />
          </div>
          <div className="xl:col-span-1">
            <ActivityFeed onNavigate={onNavigate} />
          </div>
        </div>
      ),
    },
  };

  const greeting = (() => {
    const h = new Date().getHours();
    const name = isDemoMode ? "Visitante" : (user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "");
    const timeGreeting = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    return name ? `${timeGreeting}, ${name}` : timeGreeting;
  })();

  const subtitle = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Pronto para prospectar? Veja o que aconteceu enquanto você esteve fora.";
    if (h < 18) return "Confira os resultados das automações e novas oportunidades.";
    return "Resumo do dia — veja os destaques antes de encerrar.";
  })();

  return (
    <div className="space-y-6">
      {/* O aviso de demonstração agora é global, em src/pages/Index.tsx */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <motion.h2
            className="text-2xl font-bold"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">
              {greeting}
            </span>
            <motion.span
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, type: "spring", stiffness: 400 }}
              className="inline-block ml-2"
            >
              👋
            </motion.span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-sm text-muted-foreground mt-1 flex items-center gap-2"
          >
            {subtitle}
            <span className="inline-flex items-center gap-1 text-[10px] bg-success/10 text-success px-2 py-0.5 rounded-full font-medium">
              <motion.span
                className="h-1.5 w-1.5 rounded-full bg-success"
                animate={{ scale: [1, 1.3, 1], opacity: [1, 0.5, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              Online
            </span>
          </motion.p>
        </div>
        <div className="flex items-center gap-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-2 glass rounded-lg px-3 py-1.5 text-xs text-muted-foreground"
          >
            <Calendar className="h-3.5 w-3.5 text-primary" />
            Últimos 7 dias
          </motion.div>
          <Button
            variant={editing ? "default" : "outline"}
            size="sm"
            className="gap-1.5 text-xs h-8"
            onClick={() => setEditing(!editing)}
          >
            {editing ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {editing ? "Salvar" : "Editar Layout"}
          </Button>
          {editing && (
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs h-8" onClick={resetOrder}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {editing && ocultos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border/60 px-3 py-2">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Ocultos
          </span>
          {ocultos.map((id) => (
            <Button
              key={id}
              variant="outline"
              size="sm"
              className="gap-1.5 text-[10px] h-6"
              onClick={() => toggleVisible(id)}
            >
              <Eye className="h-3 w-3" />
              {widgets[id].title}
            </Button>
          ))}
        </div>
      )}

      {widgetsVisiveis.length === 0 && (
        <div className="rounded-lg border border-dashed border-border/60 p-6 text-center">
          <p className="text-xs text-muted-foreground">
            Todos os widgets estão ocultos. Use "Reset" para voltar ao layout padrão.
          </p>
        </div>
      )}

      {/* Grade de 2 colunas: widget de largura cheia ocupa as duas e o layout
          padrão fica igual ao empilhamento de antes. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {widgetsVisiveis.map((id, idx) => {
        const widget = widgets[id];
        const largura = larguras[id] ?? "full";
        return (
          <motion.div
            key={id}
            layout={editing}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.15 + idx * 0.1, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={!editing ? { y: -1, transition: { duration: 0.2 } } : undefined}
            draggable={editing}
            onDragStart={() => handleDragStart(idx)}
            onDragOver={(e) => handleDragOver(e, idx)}
            onDragEnd={() => { setDragOver(null); setDragging(null); }}
            onDrop={() => handleDrop(idx)}
            className={cn(
              "relative transition-all",
              classeDeLargura(largura),
              editing && "cursor-grab active:cursor-grabbing",
              dragOver === idx && dragging !== idx && "ring-2 ring-primary/30 ring-offset-2 ring-offset-background rounded-lg",
              dragging === idx && "opacity-50"
            )}
          >
            {editing && (
              <div className="absolute -top-2 left-4 z-10 flex items-center gap-1.5 bg-primary/10 border border-primary/20 rounded-full px-2.5 py-0.5">
                <GripVertical className="h-3 w-3 text-primary/60" />
                <span className="text-[9px] font-medium text-primary/80 uppercase tracking-wider">{widget.title}</span>
                <button
                  type="button"
                  className="text-primary/60 hover:text-primary"
                  title={largura === "half" ? `Expandir ${widget.title}` : `Estreitar ${widget.title}`}
                  onClick={() => alternarLargura(id)}
                >
                  {largura === "half" ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  className="text-primary/60 hover:text-primary"
                  title={`Ocultar ${widget.title}`}
                  onClick={() => toggleVisible(id)}
                >
                  <EyeOff className="h-3 w-3" />
                </button>
              </div>
            )}
            {widget.content}
          </motion.div>
        );
      })}
      </div>
    </div>
  );
};

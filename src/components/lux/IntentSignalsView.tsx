import { useState } from "react";
import { useDemo } from "@/contexts/demo-context";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { DEMO_INTENT_SIGNALS } from "@/lib/demoData";
import { Radar, TrendingUp, Eye, Globe, Briefcase, Plus, Loader2, Trash2, Pencil, Cpu, ChevronDown, ChevronRight, Building2, Newspaper, UserMinus, UserCog, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/lux/EmptyState";
import { DataError } from "@/components/lux/DataError";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { workflowApi } from "@/lib/api/workflows";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import type { Tables } from "@/integrations/supabase/types";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion } from "framer-motion";
import { agruparPorEmpresa } from "@/lib/signal-groups";
import { CompanyPicker, type EmpresaEscolhida } from "@/components/lux/CompanyPicker";
import { sanitizeUrl } from "@/lib/sanitize";

type SignalType = "website_visit" | "hiring" | "funding" | "tech_adoption" | "content_engagement" | "news" | "layoffs" | "exec_change";

const signalConfig: Record<SignalType, { label: string; icon: React.ReactNode; color: string }> = {
  website_visit: { label: "Visita ao Site", icon: <Eye className="h-3.5 w-3.5" />, color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  hiring: { label: "Contratando", icon: <Briefcase className="h-3.5 w-3.5" />, color: "bg-green-500/20 text-green-400 border-green-500/30" },
  funding: { label: "Rodada de Investimento", icon: <TrendingUp className="h-3.5 w-3.5" />, color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  tech_adoption: { label: "Adoção de Tech", icon: <Globe className="h-3.5 w-3.5" />, color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  content_engagement: { label: "Engajamento", icon: <Eye className="h-3.5 w-3.5" />, color: "bg-pink-500/20 text-pink-400 border-pink-500/30" },
  news: { label: "Notícia Relevante", icon: <Newspaper className="h-3.5 w-3.5" />, color: "bg-sky-500/20 text-sky-400 border-sky-500/30" },
  layoffs: { label: "Demissões", icon: <UserMinus className="h-3.5 w-3.5" />, color: "bg-destructive/20 text-destructive border-destructive/30" },
  exec_change: { label: "Troca de Executivo", icon: <UserCog className="h-3.5 w-3.5" />, color: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" },
};

/** Sinais por página no feed (A-095). */
export const PAGINA_DE_SINAIS = 50;

const strengthColors: Record<string, string> = {
  high: "bg-success/20 text-success border-success/30",
  medium: "bg-primary/20 text-primary border-primary/30",
  low: "bg-muted-foreground/20 text-muted-foreground border-muted-foreground/30",
};


type SignalFormProps = {
  empresaId: string | null;
  companyName: string; onEscolherEmpresa: (escolha: EmpresaEscolhida) => void;
  type: SignalType; setType: (v: SignalType) => void;
  signal: string; setSignal: (v: string) => void;
  strength: string; setStrength: (v: string) => void;
  details: string; setDetails: (v: string) => void;
};

const SignalFormFields = ({
  empresaId, companyName, onEscolherEmpresa, type, setType, signal, setSignal, strength, setStrength, details, setDetails,
}: SignalFormProps) => (
  <div className="space-y-4 mt-2">
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Empresa</Label>
      <CompanyPicker
        empresaId={empresaId}
        empresaNome={companyName}
        onEscolher={onEscolherEmpresa}
        permitirTexto
        placeholder="Buscar empresa do CRM ou digitar o nome"
      />
    </div>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Tipo</Label>
        <Select value={type} onValueChange={(v) => setType(v as SignalType)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(signalConfig).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Intensidade</Label>
        <Select value={strength} onValueChange={setStrength}>
          <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="high">🔥 Alta</SelectItem>
            <SelectItem value="medium">Média</SelectItem>
            <SelectItem value="low">Baixa</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Sinal</Label>
      <Input value={signal} onChange={(e) => setSignal(e.target.value)} placeholder="Ex: Visitou página de pricing 3x" className="h-9 text-sm" />
    </div>
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Detalhes (opcional)</Label>
      <Input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Contexto adicional" className="h-9 text-sm" />
    </div>
  </div>
);

const CreateSignalForm = (p: SignalFormProps & { createPending: boolean; onCreate: () => void }) => (
  <>
    <SignalFormFields {...p} />
    <Button onClick={p.onCreate} disabled={p.createPending || !p.companyName.trim() || !p.signal.trim()} className="w-full gap-2 mt-4">
      {p.createPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
      Registrar Sinal
    </Button>
  </>
);

const EditSignalForm = (p: SignalFormProps & { updatePending: boolean; onUpdate: () => void }) => (
  <>
    <SignalFormFields {...p} />
    <Button onClick={p.onUpdate} disabled={p.updatePending || !p.companyName.trim() || !p.signal.trim()} className="w-full gap-2 mt-4">
      {p.updatePending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
      Salvar Alterações
    </Button>
  </>
);

export const IntentSignalsView = () => {
  const { isDemoMode } = useDemo();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const confirmarAcao = useConfirmarAcao();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingSignal, setEditingSignal] = useState<Tables<"intent_signals"> | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [type, setType] = useState<SignalType>("website_visit");
  const [signal, setSignal] = useState("");
  const [strength, setStrength] = useState("medium");
  const [details, setDetails] = useState("");
  const [detectOpen, setDetectOpen] = useState(false);
  const [detectCompanyId, setDetectCompanyId] = useState("");
  const [detectCompanyName, setDetectCompanyName] = useState("");
  const [detectWebsite, setDetectWebsite] = useState("");
  const [detectResult, setDetectResult] = useState<{ name: string; category: string; strength: string }[] | null>(null);
  const [coletaOpen, setColetaOpen] = useState(false);
  const [coletaCompanyId, setColetaCompanyId] = useState("");
  const [coletaCompanyName, setColetaCompanyName] = useState("");
  const [coletaResult, setColetaResult] = useState<{ company_id: string; company_name: string; inseridos: number; ignorados: number } | null>(null);
  // A-095: o feed mostrava só os 50 sinais mais recentes e não dizia que havia
  // mais — sinal fora da janela simplesmente não existia para quem olhava.
  const [limite, setLimite] = useState(PAGINA_DE_SINAIS);

  const resetForm = () => {
    setCompanyName(""); setEmpresaId(null); setType("website_visit"); setSignal(""); setStrength("medium"); setDetails("");
  };

  const escolherEmpresa = ({ id, nome }: EmpresaEscolhida) => {
    setEmpresaId(id);
    setCompanyName(nome);
  };

  const { data: pagina, isLoading, error: signalsError, refetch } = useQuery({
    queryKey: ["intent-signals", isDemoMode, limite],
    queryFn: isDemoMode
      ? () => ({
          linhas: DEMO_INTENT_SIGNALS as unknown as Tables<"intent_signals">[],
          total: DEMO_INTENT_SIGNALS.length,
        })
      : async () => {
          // `count: exact` para o rodapé dizer quantos ficaram de fora; sem isso
          // a tela não tem como saber se o limite cortou algo.
          const { data, error, count } = await supabase
            .from("intent_signals")
            .select("*", { count: "exact" })
            .order("created_at", { ascending: false })
            .limit(limite);
          if (error) throw error;
          const linhas = data ?? [];
          return { linhas, total: count ?? linhas.length };
        },
    refetchInterval: 15_000,
    retry: 2,
    placeholderData: (anterior) => anterior,
  });

  const signals = pagina?.linhas ?? [];
  const totalDeSinais = pagina?.total ?? signals.length;
  const faltamCarregar = Math.max(totalDeSinais - signals.length, 0);

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await db.from("intent_signals").insert({
        user_id: user?.id,
        company_id: empresaId,
        company_name: companyName.trim(),
        type,
        signal: signal.trim(),
        strength,
        details: details.trim() || null,
      });
      if (error) throw error;
      // Item E3: sinal de intenção é gatilho de workflow. Fire-and-forget.
      void workflowApi.emitirEvento("sinal_de_intencao", {
        tipo: type,
        forca: strength,
        empresa: companyName.trim(),
      }).catch(() => undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["intent-signals", isDemoMode] });
      toast({ title: "Sinal registrado!" });
      setCreateOpen(false);
      resetForm();
    },
    onError: (err) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingSignal) return;
      const { data, error } = await db.from("intent_signals").update({
        company_id: empresaId,
        company_name: companyName.trim(),
        type,
        signal: signal.trim(),
        strength,
        details: details.trim() || null,
      }).eq("id", editingSignal.id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para editar este sinal.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["intent-signals", isDemoMode] });
      toast({ title: "Sinal atualizado!" });
      setEditOpen(false);
      setEditingSignal(null);
      resetForm();
    },
    onError: (err) => toast({ title: "Erro ao atualizar", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("intent_signals").delete().eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para excluir este sinal.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["intent-signals", isDemoMode] });
      toast({ title: "Sinal removido" });
    },
    onError: (err: Error) => toast({ title: "Erro ao remover o sinal", description: err.message, variant: "destructive" }),
  });

  const detectMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("technographics-detect", {
        body: {
          company_id: detectCompanyId.trim(),
          ...(detectWebsite.trim() ? { website_url: detectWebsite.trim() } : {}),
        },
      });
      if (error) throw error;
      return data as { detected: { name: string; category: string; strength: string }[]; already_known: number };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["intent-signals", isDemoMode] });
      setDetectResult(data.detected);
      if (data.detected.length === 0) {
        toast({ title: "Nenhuma tecnologia nova detectada", description: `${data.already_known} já conhecidas.` });
      } else {
        toast({ title: `${data.detected.length} tecnologia(s) detectada(s)!`, description: "Sinais registrados em Intent Signals." });
      }
    },
    onError: (err) => toast({ title: "Erro ao detectar", description: err.message, variant: "destructive" }),
  });

  // Gap D5: coleta automática de notícias (rodada, vagas, demissões, troca de
  // executivo) a partir do feed público. A edge deduplica por matéria.
  const coletaMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("news-signals-collect", {
        body: { company_id: coletaCompanyId.trim() },
      });
      if (error) throw error;
      return data as { resultado: { company_id: string; company_name: string; inseridos: number; ignorados: number } };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["intent-signals", isDemoMode] });
      setColetaResult(data.resultado);
      toast({
        title: data.resultado.inseridos > 0
          ? `${data.resultado.inseridos} sinal(is) de notícia coletado(s)`
          : "Nenhuma notícia nova",
        description: `${data.resultado.ignorados} matéria(s) já registrada(s).`,
      });
    },
    onError: (err: Error) => toast({ title: "Erro ao coletar notícias", description: err.message, variant: "destructive" }),
  });

  const openEdit = (s: Tables<"intent_signals">) => {
    setEditingSignal(s);
    setEmpresaId(s.company_id ?? null);
    setCompanyName(s.company_name);
    setType(s.type as SignalType);
    setSignal(s.signal);
    setStrength(s.strength);
    setDetails(s.details || "");
    setEditOpen(true);
  };

  const highCount = signals.filter((s) => s.strength === "high").length;
  const medCount = signals.filter((s) => s.strength === "medium").length;
  const lowCount = signals.filter((s) => s.strength === "low").length;

  const grupos = agruparPorEmpresa(signals);
  const [expandidas, setExpandidas] = useState<Record<string, boolean>>({});
  const alternar = (empresa: string) =>
    setExpandidas((atual) => ({ ...atual, [empresa]: !(atual[empresa] ?? true) }));

  const formFieldsProps = {
    empresaId,
    companyName,
    onEscolherEmpresa: escolherEmpresa,
    type,
    setType,
    signal,
    setSignal,
    strength,
    setStrength,
    details,
    setDetails,
    createPending: createMutation.isPending,
    updatePending: updateMutation.isPending,
    onCreate: () => createMutation.mutate(),
    onUpdate: () => updateMutation.mutate(),
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Radar className="h-6 w-6 text-primary" />
            Sinais de Intenção de Compra
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Monitore sinais que indicam propensão de compra — {totalDeSinais} sinais registrados
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Dialog open={coletaOpen} onOpenChange={(v) => { setColetaOpen(v); if (!v) { setColetaCompanyId(""); setColetaCompanyName(""); setColetaResult(null); } }}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2"><Newspaper className="h-4 w-4" /> Coletar Notícias</Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border/50">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Newspaper className="h-5 w-5 text-primary" /> Coletar Sinais de Notícias
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Empresa</Label>
                  <CompanyPicker
                    empresaId={coletaCompanyId || null}
                    empresaNome={coletaCompanyName}
                    onEscolher={({ id, nome }) => { setColetaCompanyId(id ?? ""); setColetaCompanyName(nome); }}
                    placeholder="Buscar empresa do CRM"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Lê o feed público de notícias dos últimos 30 dias e procura rodada de investimento, vagas,
                    demissões e troca de executivo. Matéria já registrada não é duplicada.
                  </p>
                </div>
                {coletaResult && (
                  <div className="rounded-lg border border-border/50 bg-secondary/20 p-3">
                    <p className="text-xs text-foreground font-medium">
                      {coletaResult.inseridos} sinal(is) novo(s) · {coletaResult.ignorados} matéria(s) já conhecida(s)
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">{coletaResult.company_name}</p>
                  </div>
                )}
                <Button onClick={() => coletaMutation.mutate()} disabled={coletaMutation.isPending || !coletaCompanyId.trim()} className="w-full gap-2">
                  {coletaMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Newspaper className="h-4 w-4" />}
                  Coletar agora
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={detectOpen} onOpenChange={(v) => { setDetectOpen(v); if (!v) { setDetectCompanyId(""); setDetectCompanyName(""); setDetectWebsite(""); setDetectResult(null); } }}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2"><Cpu className="h-4 w-4" /> Detectar Tecnologias</Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border/50">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-primary" /> Detectar Tecnologias do Site
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Empresa</Label>
                  <CompanyPicker
                    empresaId={detectCompanyId || null}
                    empresaNome={detectCompanyName}
                    onEscolher={({ id, nome }) => { setDetectCompanyId(id ?? ""); setDetectCompanyName(nome); }}
                    placeholder="Buscar empresa do CRM"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">URL do Site (opcional — usa website da empresa se omitido)</Label>
                  <Input value={detectWebsite} onChange={(e) => setDetectWebsite(e.target.value)} placeholder="https://empresa.com.br" className="h-9 text-sm" />
                </div>
                {detectResult && detectResult.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground font-medium">Tecnologias detectadas:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {detectResult.map((t) => (
                        <Badge key={t.name} variant="outline" className="text-xs gap-1">
                          <Globe className="h-3 w-3" /> {t.name} · {t.category}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                <Button
                  className="w-full gap-2"
                  onClick={() => detectMutation.mutate()}
                  disabled={!detectCompanyId.trim() || detectMutation.isPending}
                >
                  {detectMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cpu className="h-4 w-4" />}
                  {detectMutation.isPending ? "Analisando site..." : "Detectar agora"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={createOpen} onOpenChange={(v) => { setCreateOpen(v); if (!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Registrar Sinal</Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border/50">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Radar className="h-5 w-5 text-primary" /> Novo Sinal de Intenção
                </DialogTitle>
              </DialogHeader>
              <CreateSignalForm {...formFieldsProps} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (!v) { setEditingSignal(null); resetForm(); } }}>
        <DialogContent className="bg-card border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-primary" /> Editar Sinal
            </DialogTitle>
          </DialogHeader>
          <EditSignalForm {...formFieldsProps} />
        </DialogContent>
      </Dialog>

      {/* Strength summary */}
      <div className="grid grid-cols-3 gap-4">
        {([
          { key: "high", count: highCount, label: "Alta Intenção" },
          { key: "medium", count: medCount, label: "Média Intenção" },
          { key: "low", count: lowCount, label: "Baixa Intenção" },
        ] as const).map(({ key, count, label }) => (
          <div key={key} className="glass rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
              <Badge variant="outline" className={`text-xs ${strengthColors[key]}`}>{count}</Badge>
            </div>
            <p className="text-2xl font-bold font-mono text-foreground mt-2">{count}</p>
            <p className="text-xs text-muted-foreground">sinais detectados</p>
          </div>
        ))}
      </div>

      {/* Signals list */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="p-4 border-b border-border/50">
          <h3 className="font-semibold text-foreground text-sm">Sinais por empresa</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {grupos.length} empresa{grupos.length === 1 ? "" : "s"} com sinal ? clique para abrir e editar cada sinal
          </p>
        </div>

        {signalsError ? (
          <div className="p-4">
            <DataError message={signalsError.message} onRetry={() => refetch()} />
          </div>
        ) : isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-64" />
                </div>
              </div>
            ))}
          </div>
        ) : signals.length === 0 ? (
          <EmptyState
            icon={Radar}
            title="Nenhum sinal registrado"
            description="Sinais de intenção aparecerão aqui. Clique em 'Registrar Sinal' para adicionar manualmente."
            actionLabel="Registrar sinal"
            onAction={() => setCreateOpen(true)}
          />
        ) : (
          <div className="divide-y divide-border/20">
            {grupos.map((grupo, i) => {
              // Grupos comecam abertos (preserva o fluxo de excluir/editar sem
              // clique extra); o usuario pode recolher explicitamente.
              const aberto = expandidas[grupo.empresa] ?? true;
              const tipoPredominante = grupo.tipos[0] as SignalType | undefined;
              const configGrupo = (tipoPredominante && signalConfig[tipoPredominante]) || signalConfig.website_visit;
              return (
                <motion.div
                  key={grupo.empresa}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <button
                    type="button"
                    onClick={() => alternar(grupo.empresa)}
                    aria-expanded={aberto}
                    className="w-full text-left p-4 hover:bg-secondary/20 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg flex items-center justify-center border bg-secondary/40 border-border/60 flex-shrink-0">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm text-foreground truncate">{grupo.empresa}</span>
                          <Badge variant="outline" className={`text-[10px] ${strengthColors[grupo.forca] || strengthColors.medium}`}>
                            {grupo.forca === "high" ? "?? Alta" : grupo.forca === "medium" ? "Média" : "Baixa"}
                          </Badge>
                          {tipoPredominante && (
                            <Badge variant="outline" className={`text-[10px] ${configGrupo.color}`}>
                              {configGrupo.label}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {grupo.total} sinal{grupo.total === 1 ? "" : "s"}
                          {grupo.fortes > 0 && ` ? ${grupo.fortes} forte${grupo.fortes === 1 ? "" : "s"}`}
                          {` ? mais recente `}
                          {(() => {
                            try { return formatDistanceToNow(new Date(grupo.ultimoEm), { addSuffix: true, locale: ptBR }); }
                            catch { return grupo.ultimoEm; }
                          })()}
                        </p>
                      </div>
                    </div>
                    {aberto ? <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                  </button>
                  {aberto && (
                  <div className="divide-y divide-border/20 border-t border-border/30">
            {grupo.sinais.map((sig, i) => {
              const config = signalConfig[sig.type as SignalType] || signalConfig.website_visit;
              return (
                <motion.div
                  key={sig.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="p-4 hover:bg-secondary/20 transition-colors group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center border ${config.color} flex-shrink-0 mt-0.5`}>
                        {config.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant="outline" className={`text-[10px] ${strengthColors[sig.strength] || strengthColors.medium}`}>
                            {sig.strength === "high" ? "🔥 Alta" : sig.strength === "medium" ? "Média" : "Baixa"}
                          </Badge>
                          <Badge variant="outline" className={`text-[10px] ${config.color}`}>
                            {config.label}
                          </Badge>
                        </div>
                        <p className="text-sm text-foreground">{sig.signal}</p>
                        {sig.details && <p className="text-xs text-muted-foreground mt-1">{sig.details}</p>}
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {(() => {
                            try { return formatDistanceToNow(new Date(sig.created_at), { addSuffix: true, locale: ptBR }); }
                            catch { return sig.created_at; }
                          })()}
                        </p>
                        {(() => {
                          const meta = sig.metadata as { url?: string } | null;
                          const materia = typeof meta?.url === "string" ? sanitizeUrl(meta.url) : "";
                          return materia ? (
                            <a
                              href={materia}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="text-[10px] text-primary hover:underline mt-1 inline-flex items-center gap-1"
                            >
                              <ExternalLink className="h-3 w-3" /> abrir matéria
                            </a>
                          ) : null;
                        })()}
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => openEdit(sig)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() =>
                          void confirmarAcao(
                            {
                              titulo: "Excluir este sinal?",
                              descricao: "O sinal sai do feed e do histórico da empresa. Não há como desfazer.",
                              rotulo: "Excluir sinal",
                            },
                            () => deleteMutation.mutate(sig.id),
                          )
                        }>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
                  </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {faltamCarregar > 0 && (
          <div className="border-t border-border/60 p-3 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLimite((atual) => atual + PAGINA_DE_SINAIS)}
              disabled={isLoading}
            >
              Carregar mais {Math.min(faltamCarregar, PAGINA_DE_SINAIS)} de {faltamCarregar}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
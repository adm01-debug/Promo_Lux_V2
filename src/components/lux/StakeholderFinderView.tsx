import { useState, useMemo, useEffect } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { ViewSkeleton } from "@/components/lux/ViewSkeleton";
import { useDemo } from "@/contexts/demo-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { DEMO_STAKEHOLDERS } from "@/lib/demoData";
import { DataError } from "@/components/lux/DataError";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import {
  Users,
  Search,
  Filter,
  Crown,
  Briefcase,
  Building2,
  Mail,
  X,
  Zap,
  UserCheck,
  UserX,
  Shield,
  Target,
  TrendingUp,
  Eye,
  Brain,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkedinIcon as Linkedin } from "@/components/lux/icons/LinkedinIcon";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { AnimatePresence } from "framer-motion";
import { StakeholderCard } from "./stakeholders/StakeholderCard";
import { ContactHistory } from "./stakeholders/ContactHistory";
import { StakeholderListRow } from "./stakeholders/StakeholderListRow";
import { useLeadScores } from "@/hooks/useLeadScores";
import { useContactTimeline } from "@/hooks/useContactTimeline";
import { useAcaoDeAtalho } from "@/lib/acaoDeAtalho";
import {
  StakeholderEditDialog,
  type StakeholderEditavel,
} from "./stakeholders/StakeholderEditDialog";

/**
 * Só os campos que esta tela exibe. `raw_data` (bloco JSON do provedor),
 * `notes`, `phone`, `source` e as datas ficaram fora da consulta na etapa 237:
 * nenhum card nem linha da lista lê qualquer um deles.
 */
interface Stakeholder {
  id: string;
  full_name: string;
  role: string | null;
  department: string | null;
  seniority: string | null;
  email: string | null;
  linkedin_url: string | null;
  confidence_score: number | null;
  tags: string[] | null;
}

/** Colunas pedidas ao servidor para a lista. */
const COLUNAS_LISTA =
  "id, full_name, role, department, seniority, email, linkedin_url, confidence_score, tags" as const;

/** Colunas mínimas que alimentam os cartões de resumo e as facetas. */
const COLUNAS_RESUMO =
  "department, seniority, email, linkedin_url, confidence_score" as const;

const ITENS_POR_PAGINA = 24;

/**
 * Teto de linhas lidas para os cartões de resumo e as contagens das facetas:
 * o PostgREST não agrupa nem calcula média, então esses números saem de uma
 * amostra de colunas curtas. Passando do teto a tela avisa (achado G19-1).
 */
const TETO_AMOSTRA_RESUMO = 5_000;

/** Escapa um valor para dentro de `.or(...)` do PostgREST. */
const valorOr = (valor: string) =>
  `"${valor.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** Superfície mínima do query builder usada pelo tradutor de filtros. */
interface CadeiaFiltro {
  or(filtro: string): CadeiaFiltro;
  in(coluna: string, valores: string[]): CadeiaFiltro;
}

/**
 * Traduz busca e facetas para filtros do servidor (etapa 235). Sem isso a
 * página 2 filtraria apenas o que veio na página 2.
 *
 * Limite conhecido: a busca livre não cobre mais um PEDAÇO de etiqueta —
 * `tags` é um array e o PostgREST só compara elemento inteiro (`cs`). Digitar
 * a etiqueta completa continua funcionando.
 */
function aplicaFiltrosServidor<Q>(
  query: Q,
  busca: string,
  departamentos: Set<string>,
  senioridades: Set<string>,
): Q {
  let q = query as unknown as CadeiaFiltro;

  const termo = busca.trim();
  if (termo) {
    const alvo = valorOr(`%${termo}%`);
    const alternativas = [
      `full_name.ilike.${alvo}`,
      `role.ilike.${alvo}`,
      `department.ilike.${alvo}`,
      `email.ilike.${alvo}`,
    ];
    if (!/[{},"\\]/.test(termo)) alternativas.push(`tags.cs.{${termo}}`);
    q = q.or(alternativas.join(","));
  }

  const depts = Array.from(departamentos);
  if (depts.length > 0) {
    const reais = depts.filter((d) => d !== "Outro");
    const alternativas = reais.map((d) => `department.eq.${valorOr(d)}`);
    if (reais.length !== depts.length) {
      alternativas.push("department.is.null", 'department.eq.""');
    }
    q = q.or(alternativas.join(","));
  }

  const sens = Array.from(senioridades);
  if (sens.length > 0) {
    const reais = sens.filter((s) => s !== "unknown");
    if (reais.length === sens.length) {
      q = q.in("seniority", reais);
    } else {
      const alternativas = reais.map((s) => `seniority.eq.${valorOr(s)}`);
      alternativas.push(
        "seniority.is.null",
        'seniority.eq.""',
        "seniority.eq.unknown",
      );
      q = q.or(alternativas.join(","));
    }
  }

  return q as unknown as Q;
}

/** Mesmo filtro, em memória. Usado SÓ no modo demonstração. */
function filtraEmMemoria(
  lista: Stakeholder[],
  busca: string,
  departamentos: Set<string>,
  senioridades: Set<string>,
): Stakeholder[] {
  const termo = busca.toLowerCase();
  return lista.filter((s) => {
    const matchSearch =
      !termo ||
      s.full_name.toLowerCase().includes(termo) ||
      (s.role && s.role.toLowerCase().includes(termo)) ||
      (s.department && s.department.toLowerCase().includes(termo)) ||
      (s.email && s.email.toLowerCase().includes(termo)) ||
      (s.tags && s.tags.some((t) => t.toLowerCase().includes(termo)));
    const matchDept =
      departamentos.size === 0 || departamentos.has(s.department || "Outro");
    const matchSen =
      senioridades.size === 0 || senioridades.has(s.seniority || "unknown");
    return matchSearch && matchDept && matchSen;
  });
}

const seniorityConfig: Record<
  string,
  { label: string; icon: React.ReactNode; color: string; priority: number }
> = {
  "c-level": {
    label: "C-Level",
    icon: <Crown className="h-3 w-3" />,
    color: "bg-primary/20 text-primary border-primary/40",
    priority: 1,
  },
  vp: {
    label: "VP",
    icon: <Shield className="h-3 w-3" />,
    color: "bg-warning/20 text-warning-text border-warning/40",
    priority: 2,
  },
  director: {
    label: "Diretor",
    icon: <Target className="h-3 w-3" />,
    color: "bg-success/20 text-success-text border-success/40",
    priority: 3,
  },
  manager: {
    label: "Gerente",
    icon: <Briefcase className="h-3 w-3" />,
    color: "bg-info/20 text-info-text border-info/40",
    priority: 4,
  },
  coordinator: {
    label: "Coordenador",
    icon: <UserCheck className="h-3 w-3" />,
    color: "bg-primary/20 text-primary-text border-primary/40",
    priority: 5,
  },
  senior: {
    label: "Sênior",
    icon: <TrendingUp className="h-3 w-3" />,
    color: "bg-info/20 text-info-text border-info/40",
    priority: 6,
  },
  analyst: {
    label: "Analista",
    icon: <Eye className="h-3 w-3" />,
    color: "bg-muted text-muted-foreground border-border/50",
    priority: 7,
  },
  unknown: {
    label: "Outro",
    icon: <Users className="h-3 w-3" />,
    color: "bg-muted text-muted-foreground border-border/50",
    priority: 8,
  },
};

const getSeniority = (s: string | null) =>
  seniorityConfig[s || "unknown"] || seniorityConfig["unknown"];

/** Linha mínima usada só para os cartões de resumo e as facetas. */
interface LinhaResumo {
  department: string | null;
  seniority: string | null;
  email: string | null;
  linkedin_url: string | null;
  confidence_score: number | null;
}

/** Monta facetas e cartões de resumo a partir da amostra lida do servidor. */
function resumeLinhas(linhas: LinhaResumo[], total: number) {
  const porDept = new Map<string, number>();
  const porSen = new Map<string, number>();
  let decisores = 0;
  let comEmail = 0;
  let comLinkedin = 0;
  let somaScore = 0;
  for (const s of linhas) {
    const dept = s.department || "Outro";
    porDept.set(dept, (porDept.get(dept) || 0) + 1);
    const sen = s.seniority || "unknown";
    porSen.set(sen, (porSen.get(sen) || 0) + 1);
    if (["c-level", "vp", "director"].includes(s.seniority || "")) decisores++;
    if (s.email) comEmail++;
    if (s.linkedin_url) comLinkedin++;
    somaScore += s.confidence_score || 0;
  }
  return {
    departments: Array.from(porDept.entries()).sort((a, b) => b[1] - a[1]),
    seniorityGroups: Array.from(porSen.entries()).sort(
      (a, b) =>
        (seniorityConfig[a[0]]?.priority ?? 99) -
        (seniorityConfig[b[0]]?.priority ?? 99),
    ),
    total,
    decisores,
    comEmail,
    comLinkedin,
    avgScore: linhas.length > 0 ? Math.round(somaScore / linhas.length) : 0,
    truncado: total > linhas.length,
  };
}

export const StakeholderFinderView = () => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const [search, setSearch] = useState("");
  const [selectedDepts, setSelectedDepts] = useState<Set<string>>(new Set());
  const [selectedSeniority, setSelectedSeniority] = useState<Set<string>>(
    new Set(),
  );
  const [emEdicao, setEmEdicao] = useState<StakeholderEditavel | null>(null);
  const [nomeEmpresaEmEdicao, setNomeEmpresaEmEdicao] = useState<string | null>(
    null,
  );
  const [edicaoAberta, setEdicaoAberta] = useState(false);
  // `null` em `emEdicao` com o diálogo aberto = criação.
  const [criacaoAberta, setCriacaoAberta] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // A busca vai para o servidor; sem atraso sairia uma consulta por tecla.
  const [buscaServidor, setBuscaServidor] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setBuscaServidor(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  // Busca ou filtro novo sempre volta para a primeira pagina.
  const [currentPage, setCurrentPage] = useResetOnChange(
    `${buscaServidor}|${[...selectedDepts].sort().join(",")}|${selectedSeniority}`,
    1,
  );

  // Scores de lead (cargo + canais + engajamento) vêm materializados do banco.
  const { byId: leadScoreById, refresh: refreshScores } = useLeadScores();
  const qc = useQueryClient();

  const aiScoreAllMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(
        ids.map((id) =>
          supabase.functions.invoke("lead-score-ai", {
            body: { stakeholder_id: id },
          }),
        ),
      );
      const ok = results.filter((r) => r.status === "fulfilled").length;
      return ok;
    },
    onSuccess: (ok) => {
      toast({
        title: `${ok} scores IA calculados`,
        description: "Lead scores atualizados com Gemini.",
      });
      void qc.invalidateQueries({ queryKey: ["lead_scores"] });
    },
    onError: (err: Error) =>
      toast({
        title: "Erro no score IA",
        description: err.message,
        variant: "destructive",
      }),
  });

  const abrirEdicao = async (s: Stakeholder) => {
    if (isDemoMode) {
      setEmEdicao({ ...s, phone: null, notes: null });
      setEdicaoAberta(true);
      return;
    }
    const { data, error } = await db
      .from("stakeholders")
      .select(
        "id, full_name, role, department, email, phone, linkedin_url, tags, notes, companies(name)",
      )
      .eq("id", s.id)
      .maybeSingle();
    if (error) {
      toast({
        title: "Erro ao abrir stakeholder",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    const linha = data as
      | (StakeholderEditavel & { companies?: { name: string | null } | null })
      | null;
    if (linha) {
      setNomeEmpresaEmEdicao(linha.companies?.name ?? null);
      setEmEdicao(linha);
    } else {
      setNomeEmpresaEmEdicao(null);
      setEmEdicao({ ...s, phone: null, notes: null });
    }
    setEdicaoAberta(true);
  };

  const inicio = (currentPage - 1) * ITENS_POR_PAGINA;

  const {
    data: pagina,
    isLoading,
    isFetching,
    error: stakeholdersError,
    refetch,
  } = useQuery<{ linhas: Stakeholder[]; total: number }>({
    queryKey: [
      "stakeholders",
      isDemoMode,
      activeOrgId,
      currentPage,
      buscaServidor,
      Array.from(selectedDepts).sort(),
      Array.from(selectedSeniority).sort(),
    ],
    queryFn: isDemoMode
      ? () => {
          const todos = filtraEmMemoria(
            DEMO_STAKEHOLDERS as Stakeholder[],
            buscaServidor,
            selectedDepts,
            selectedSeniority,
          );
          return {
            linhas: todos.slice(inicio, inicio + ITENS_POR_PAGINA),
            total: todos.length,
          };
        }
      : async () => {
          const consulta = db
            .from("stakeholders")
            .select(COLUNAS_LISTA, { count: "exact" });
          const { data, error, count } = await aplicaFiltrosServidor(
            consulta,
            buscaServidor,
            selectedDepts,
            selectedSeniority,
          )
            .order("confidence_score", { ascending: false, nullsFirst: false })
            .order("id", { ascending: true })
            .range(inicio, inicio + ITENS_POR_PAGINA - 1);
          if (error) throw error;
          return { linhas: (data ?? []) as Stakeholder[], total: count ?? 0 };
        },
    enabled: isDemoMode || !!activeOrgId,
    placeholderData: keepPreviousData,
  });

  const filtered = useMemo(() => pagina?.linhas ?? [], [pagina]);

  // Histórico do decisor (G02-B3): só consulta quando um cartão está aberto.
  const contatoExpandido = useMemo(
    () => (expandedId ? (filtered.find((s) => s.id === expandedId) ?? null) : null),
    [expandedId, filtered],
  );
  const { data: historicoDoContato, isLoading: carregandoHistorico } = useContactTimeline(contatoExpandido, !!expandedId);
  const totalFiltrado = pagina?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / ITENS_POR_PAGINA));
  const paginaSegura = Math.min(currentPage, totalPaginas);

  // A pagina atual pode nao existir mais depois de filtrar.
  if (currentPage > totalPaginas) setCurrentPage(totalPaginas);

  // Resumo e facetas: contagens de toda a organização, não só da página.
  const { data: resumo } = useQuery<{
    departments: [string, number][];
    seniorityGroups: [string, number][];
    total: number;
    decisores: number;
    comEmail: number;
    comLinkedin: number;
    avgScore: number;
    truncado: boolean;
  }>({
    queryKey: ["stakeholders-resumo", isDemoMode, activeOrgId],
    queryFn: isDemoMode
      ? () =>
          resumeLinhas(
            DEMO_STAKEHOLDERS as Stakeholder[],
            (DEMO_STAKEHOLDERS as Stakeholder[]).length,
          )
      : async () => {
          const { data, error, count } = await db
            .from("stakeholders")
            .select(COLUNAS_RESUMO, { count: "exact" })
            .range(0, TETO_AMOSTRA_RESUMO - 1);
          if (error) throw error;
          const linhas = (data ?? []).map((s) => ({
            department: s.department,
            seniority: s.seniority,
            email: s.email,
            linkedin_url: s.linkedin_url,
            confidence_score: s.confidence_score,
          }));
          return resumeLinhas(linhas, count ?? linhas.length);
        },
    staleTime: 60_000,
    enabled: isDemoMode || !!activeOrgId,
  });

  const departments = resumo?.departments ?? [];
  const seniorityGroups = resumo?.seniorityGroups ?? [];
  const stakeholdersTotal = resumo?.total ?? totalFiltrado;

  const toggleSet = (
    set: Set<string>,
    value: string,
    setter: (s: Set<string>) => void,
  ) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  };

  const copyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    toast({ title: "Email copiado!", description: email });
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const clearFilters = () => {
    setSelectedDepts(new Set());
    setSelectedSeniority(new Set());
    setSearch("");
  };

  // E049: escolher um stakeholder na paleta de comandos (Ctrl+K) só trocava de
  // tela. Aqui o contato é localizado pelo id — a linha pode estar em outra
  // página ou escondida por um filtro ativo, então os filtros são limpos e a
  // página é refeita pela posição do contato na lista sem filtro.
  useAcaoDeAtalho("stakeholders", "abrir", async (dados) => {
    const id = typeof dados?.id === "string" ? dados.id : null;
    if (!id) return;
    setSelectedDepts(new Set());
    setSelectedSeniority(new Set());
    setSearch("");
    try {
      const posicao = isDemoMode
        ? (DEMO_STAKEHOLDERS as Stakeholder[]).findIndex((s) => s.id === id)
        : await (async () => {
            const alvo = await db
              .from("stakeholders")
              .select("id, confidence_score")
              .eq("id", id)
              .maybeSingle();
            if (alvo.error || !alvo.data) return -1;
            const score = alvo.data.confidence_score ?? null;
            const anteriores = db
              .from("stakeholders")
              .select("id", { count: "exact", head: true })
              .order("confidence_score", {
                ascending: false,
                nullsFirst: false,
              })
              .order("id", { ascending: true });
            // Mesma ordenação da lista: score desc, id asc. Conta quantos vêm antes.
            const filtro =
              score === null
                ? anteriores.is("confidence_score", null).lt("id", id)
                : anteriores.or(
                    `confidence_score.gt.${score},and(confidence_score.eq.${score},id.lt.${id})`,
                  );
            const { count, error } = await filtro;
            if (error) throw error;
            return count ?? 0;
          })();
      if (posicao < 0) {
        toast({
          title: "Stakeholder não encontrado",
          description: "O contato pode ter sido removido.",
          variant: "destructive",
        });
        return;
      }
      setViewMode("grid");
      setCurrentPage(Math.floor(posicao / ITENS_POR_PAGINA) + 1);
      setExpandedId(id);
      requestAnimationFrame(() => {
        document
          .querySelector(`[data-stakeholder-id="${id}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    } catch {
      // Sem a posição exata, ao menos abre o cartão na página em que estiver.
      setExpandedId(id);
    }
  });
  const totalFilters = selectedDepts.size + selectedSeniority.size;

  const decisores = resumo?.decisores ?? 0;
  const comEmail = resumo?.comEmail ?? 0;
  const comLinkedin = resumo?.comLinkedin ?? 0;
  const avgScore = resumo?.avgScore ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" /> Stakeholder Finder
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Descubra decisores e influenciadores — {stakeholdersTotal}{" "}
            stakeholders mapeados
          </p>
          {resumo?.truncado && (
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Cartões de resumo e contagens dos filtros calculados sobre os
              primeiros {TETO_AMOSTRA_RESUMO.toLocaleString("pt-BR")}{" "}
              stakeholders; a lista e o total acima vêm completos do servidor.
            </p>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            disabled={isDemoMode}
            title={
              isDemoMode
                ? "A criação de contato fica desligada no modo demonstração"
                : "Cadastrar um contato manualmente e vinculá-lo a uma empresa"
            }
            onClick={() => setCriacaoAberta(true)}
            className="gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo stakeholder
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={aiScoreAllMutation.isPending || filtered.length === 0}
            onClick={() =>
              aiScoreAllMutation.mutate(filtered.slice(0, 20).map((s) => s.id))
            }
            title="Recalcula os scores dos stakeholders visíveis usando Gemini AI (máx 20)"
            className="gap-1.5 text-xs"
          >
            {aiScoreAllMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Brain className="h-3.5 w-3.5" />
            )}
            Score IA
          </Button>
          <div className="flex rounded-lg border border-border/50 overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${viewMode === "grid" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${viewMode === "list" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              Lista
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Decisores",
            value: decisores,
            sub: "C-Level + VP + Dir",
            color: "text-primary",
            icon: <Crown className="h-4 w-4 text-primary" />,
          },
          {
            label: "Com Email",
            value: comEmail,
            sub: `${Math.round((comEmail / Math.max(stakeholdersTotal, 1)) * 100)}% cobertura`,
            color: "text-success",
            icon: <Mail className="h-4 w-4 text-success" />,
          },
          {
            label: "Com LinkedIn",
            value: comLinkedin,
            sub: `${Math.round((comLinkedin / Math.max(stakeholdersTotal, 1)) * 100)}% perfis`,
            color: "text-info-text",
            icon: <Linkedin className="h-4 w-4 text-info-text" />,
          },
          {
            label: "Score Médio",
            value: avgScore,
            sub: "Confiança de dados",
            color: "text-primary",
            icon: <Zap className="h-4 w-4 text-primary" />,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="glass rounded-lg p-4 group hover:border-primary/30 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                {stat.label}
              </span>
              {stat.icon}
            </div>
            <p className={`text-2xl font-bold font-mono mt-1 ${stat.color}`}>
              {stat.value}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {stat.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="flex gap-5 flex-col lg:flex-row">
        <div className="lg:w-56 flex-shrink-0">
          <div className="glass rounded-lg p-4 space-y-4 sticky top-20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-primary" /> Filtros
              </span>
              {totalFilters > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
                >
                  <X className="h-3 w-3" /> Limpar ({totalFilters})
                </button>
              )}
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Nome, cargo, email..."
                className="pl-8 h-8 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                Senioridade
              </p>
              <div className="space-y-1">
                {seniorityGroups.map(([key, count]) => {
                  const config = getSeniority(key);
                  return (
                    <button
                      key={key}
                      onClick={() =>
                        toggleSet(selectedSeniority, key, setSelectedSeniority)
                      }
                      className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-all ${selectedSeniority.has(key) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
                    >
                      <span className="flex items-center gap-1.5">
                        {config.icon}
                        {config.label}
                      </span>
                      <span className="font-mono text-[10px]">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                Departamento
              </p>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {departments.map(([dept, count]) => (
                  <button
                    key={dept}
                    onClick={() =>
                      toggleSet(selectedDepts, dept, setSelectedDepts)
                    }
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-all ${selectedDepts.has(dept) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" />
                      {dept}
                    </span>
                    <span className="font-mono text-[10px]">{count}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              {totalFiltrado} stakeholder{totalFiltrado !== 1 ? "s" : ""}{" "}
              encontrado{totalFiltrado !== 1 ? "s" : ""}
              {isFetching && (
                <Loader2
                  className="h-3 w-3 animate-spin"
                  aria-label="Atualizando"
                />
              )}
            </span>
          </div>

          {stakeholdersError ? (
            <DataError
              message={stakeholdersError.message}
              onRetry={() => refetch()}
            />
          ) : isLoading ? (
            <ViewSkeleton />
          ) : filtered.length === 0 ? (
            <div className="glass rounded-lg p-12 text-center">
              <UserX className="h-10 w-10 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground mt-2">
                Nenhum stakeholder encontrado
              </p>
              {totalFilters > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-xs text-primary hover:underline mt-1"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              <AnimatePresence mode="popLayout">
                {filtered.map((s, i) => (
                  <StakeholderCard
                    key={s.id}
                    stakeholder={s}
                    index={i}
                    isExpanded={expandedId === s.id}
                    copiedEmail={copiedEmail}
                    onToggleExpand={() =>
                      setExpandedId(expandedId === s.id ? null : s.id)
                    }
                    onCopyEmail={copyEmail}
                    leadScore={leadScoreById.get(s.id)}
                    onEdit={abrirEdicao}
                    historico={
                      <ContactHistory
                        stakeholderId={s.id}
                        email={s.email}
                        aberto={expandedId === s.id}
                        dados={historicoDoContato}
                        carregando={carregandoHistorico}
                      />
                    }
                  />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="glass rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium">
                      Stakeholder
                    </th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden md:table-cell">
                      Cargo
                    </th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden lg:table-cell">
                      Departamento
                    </th>
                    <th className="text-center p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium">
                      Senioridade
                    </th>
                    <th className="text-center p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium">
                      Score
                    </th>
                    <th className="text-center p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden sm:table-cell">
                      Contato
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {filtered.map((s, i) => (
                    <StakeholderListRow
                      key={s.id}
                      stakeholder={s}
                      index={i}
                      copiedEmail={copiedEmail}
                      onCopyEmail={copyEmail}
                      onEdit={abrirEdicao}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalFiltrado > 0 && (
            <div className="glass rounded-lg flex items-center justify-between px-4 py-3">
              <span className="text-xs text-muted-foreground">
                Mostrando {inicio + 1}–
                {Math.min(inicio + ITENS_POR_PAGINA, totalFiltrado)} de{" "}
                {totalFiltrado} stakeholders
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={paginaSegura <= 1}
                  onClick={() => setCurrentPage(paginaSegura - 1)}
                  aria-label="Pagina anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs text-muted-foreground font-mono">
                  {paginaSegura} / {totalPaginas}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={paginaSegura >= totalPaginas}
                  onClick={() => setCurrentPage(paginaSegura + 1)}
                  aria-label="Proxima pagina"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <StakeholderEditDialog
        stakeholder={emEdicao}
        companyNome={nomeEmpresaEmEdicao}
        open={edicaoAberta}
        onOpenChange={(aberto) => {
          setEdicaoAberta(aberto);
          if (!aberto) {
            setEmEdicao(null);
            setNomeEmpresaEmEdicao(null);
          }
        }}
        onSalvo={() => {
          refreshScores.mutate();
        }}
      />
      <StakeholderEditDialog
        stakeholder={null}
        open={criacaoAberta}
        onOpenChange={setCriacaoAberta}
        onSalvo={() => {
          setCurrentPage(1);
          refreshScores.mutate();
        }}
      />
    </div>
  );
};

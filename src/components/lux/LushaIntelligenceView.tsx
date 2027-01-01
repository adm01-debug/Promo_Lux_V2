import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Building2, Coins, History, Loader2, Search, Sparkles, Users2 } from "lucide-react";
import { downloadCSV } from "@/lib/exportCSV";
import { CardNovaBusca, type SearchPhase } from "@/components/lux/lusha/CardNovaBusca";
import { HistoricoDeBuscasCard } from "@/components/lux/lusha/historico/HistoricoDeBuscasCard";
import { useHistoricoDeBuscas } from "@/components/lux/lusha/historico/useHistoricoDeBuscas";
import { useNotificacoesDeBusca } from "@/components/lux/lusha/notificacoes/preferenciasDeNotificacao";
import type { DMHistoryEntry } from "@/components/lux/lusha/historyUtils";
import { LushaCookieHealthBanner } from "@/components/lux/lusha/LushaCookieHealthBanner";
import { OracleV2Panel } from "@/components/lux/lusha/OracleV2Panel";
import { OracleV2ErrorBoundary } from "@/components/lux/lusha/OracleV2ErrorBoundary";
import { LushaCreditUsagePanel } from "@/components/lux/lusha/LushaCreditUsagePanel";
import { OrgCreditBudgetCard } from "@/components/lux/lusha/OrgCreditBudgetCard";
import { usePermissions } from "@/hooks/usePermissions";
import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";

// ── Tipos, constantes e componentes extraídos (R30 — refactor safety) ──
import { DEPT_GROUPS } from "@/components/lux/lusha/constants";
import { useRevelarDecisor } from "@/hooks/useRevelarDecisor";
import { SessionsPanel } from "@/components/lux/lusha/SessionsPanel";
import { ResultadosDaBuscaTab } from "@/components/lux/lusha/ResultadosDaBuscaTab";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { DetailsModal, type DetailsModalState } from "@/components/lux/lusha/DetailsModal";
import { PreferenciasDeNotificacoesDialog } from "@/components/lux/lusha/notificacoes/PreferenciasDeNotificacoesDialog";
import type {
  LushaContact,
  LushaSession,
  SearchResponse,
  DMCompanyResult,
  DMResponse,
} from "@/components/lux/lusha/types";

export const LushaIntelligenceView = () => {
  const queryClient = useQueryClient();
  const { activeOrgId } = useActiveOrganization();
  const [companyName, setCompanyName] = useState("");
  const [selectedDepts, setSelectedDepts] = useState<Set<string>>(new Set());
  const [lastResult, setLastResult] = useState<SearchResponse | null>(null);
  const [cookieAlert, setCookieAlert] = useState<string | null>(null);
  const [domain, setDomain] = useState("");
  const [linkedinCompanyUrl, setLinkedinCompanyUrl] = useState("");
  const [domainError, setDomainError] = useState<string | null>(null);
  const [linkedinError, setLinkedinError] = useState<string | null>(null);
  const [dmResults, setDmResults] = useState<DMCompanyResult[] | null>(null);
  const [dmRequestId, setDmRequestId] = useState<string | null>(null);
  const [revealingIds, setRevealingIds] = useState<Set<string>>(new Set());
  const [revealedData, setRevealedData] = useState<Record<string, {
    emails: { email: string; type: string | null }[];
    phones: { number: string; type: string | null }[];
    error?: string;
  }>>({});
  const [detailsModal, setDetailsModal] = useState<DetailsModalState | null>(null);

  // ── Progresso da busca por domínio (fases visuais) ──
  const [searchPhase, setSearchPhase] = useState<SearchPhase>("idle");
  const [searchProgress, setSearchProgress] = useState(0);
  const [searchStatusMsg, setSearchStatusMsg] = useState<string>("");
  const [searchElapsedMs, setSearchElapsedMs] = useState(0);
  const searchStartedAtRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [rateLimitCountdown, setRateLimitCountdown] = useState<number | null>(null);
  const [copiedLinkedin, setCopiedLinkedin] = useState(false);

  // ── Histórico de buscas por domínio (sincronizado no Supabase) ──
  const {
    dmHistory,
    filteredHistory,
    avgDurationByDomain,
    historyQ,
    setHistoryQ,
    historyStatus,
    setHistoryStatus,
    historyFrom,
    setHistoryFrom,
    historyTo,
    setHistoryTo,
    filtrosAtivos,
    limparFiltros,
    exportHistoryCsv,
    recentDuplicate: buscarDuplicata,
    currentHistoryIdRef,
    startHistory,
    updateHistory,
    clearHistory,
    deleteHistoryEntry,
  } = useHistoricoDeBuscas(activeOrgId);

  // ── Estado do dialog de confirmação de exclusão ──
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // ── Preferências (na conta) e aviso de fim de busca ──
  const {
    notifPrefs,
    setNotifPrefs,
    prefsOpen,
    setPrefsOpen,
    browserNotifPermission,
    requestBrowserNotifPermission,
    notifyLongSearch,
  } = useNotificacoesDeBusca();

  // ── Deep-link: abrir aba de histórico e destacar item quando ?tab=history&historyId=... ──
  const [searchParams, setSearchParams] = useSearchParams();
  const oracleV2Enabled = useFeatureFlag("oracle_v2");
  const { isAdmin } = usePermissions();
  // A URL e a fonte de verdade da aba/destaque: mudou o parametro, o estado
  // deriva dele no proprio render.
  const tabDaUrl = searchParams.get("tab");
  const historyIdDaUrl = searchParams.get("historyId");
  const chaveDaUrl = `${tabDaUrl ?? ""}|${historyIdDaUrl ?? ""}`;
  const [resultsTab, setResultsTab] = useResetOnChange<"oracle" | "results" | "history" | "credits">(
    chaveDaUrl,
    () =>
      tabDaUrl === "history"
        ? "history"
        : tabDaUrl === "credits" && isAdmin
          ? "credits"
          : oracleV2Enabled
            ? "oracle"
            : "results",
  );
  const [highlightedHistoryId, setHighlightedHistoryId] = useResetOnChange<string | null>(
    chaveDaUrl,
    historyIdDaUrl,
  );
  useEffect(() => {
    if (!highlightedHistoryId) return;
    // Aguarda a renderização e faz scroll suave até o item
    const t = setTimeout(() => {
      const el = document.getElementById(`dm-history-${highlightedHistoryId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
    // Auto-limpa o destaque após 6s e remove parâmetro da URL
    const clear = setTimeout(() => {
      setHighlightedHistoryId(null);
      const next = new URLSearchParams(searchParams);
      next.delete("historyId");
      setSearchParams(next, { replace: true });
    }, 6000);
    return () => { clearTimeout(t); clearTimeout(clear); };
  }, [highlightedHistoryId, searchParams, setSearchParams, setHighlightedHistoryId]);

  // ── Detecção de duplicidade recente (últimas 24h) — via utilitário testado ──
  const recentDuplicate = useMemo(
    () => buscarDuplicata(domain),
    [buscarDuplicata, domain],
  );

  // ── Auto-retry de buscas falhadas (respeita fila + rate-limit) ──
  const [autoRetryEnabled, setAutoRetryEnabled] = useState(false);
  const autoRetryAttemptedRef = useRef<Set<string>>(new Set());
  // Fila derivada do historico: recalcula quando o auto-retry liga ou o
  // historico muda. Os dominios ja tentados sao filtrados no consumo da fila.
  const chaveFilaRetry = autoRetryEnabled ? dmHistory.map((h) => `${h.status}|${h.domain}`).join(",") : "";
  const [autoRetryQueue, setAutoRetryQueue] = useResetOnChange<string[]>(chaveFilaRetry, () => {
    if (!autoRetryEnabled) return [];
    const failedDomains: string[] = [];
    const seen = new Set<string>();
    for (const h of dmHistory) {
      if (h.status !== "failed") continue;
      if (seen.has(h.domain)) continue;
      seen.add(h.domain);
      failedDomains.push(h.domain);
    }
    return failedDomains;
  });

  // ── Helpers de normalização e validação ──
  const EXAMPLE_DOMAIN = "natura.com.br";
  const EXAMPLE_LINKEDIN = "linkedin.com/company/natura";

  const normalizeDomain = useCallback((input: string): string => {
    let v = (input ?? "").trim().toLowerCase();
    if (!v) return "";
    // remove protocolo, www, path, query e hash
    v = v.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
    v = v.split("/")[0].split("?")[0].split("#")[0];
    // Converte IDN (ex.: "café.com.br") para punycode ("xn--caf-dma.com.br")
    // usando o parser nativo do navegador — cobre unicode/emoji domains.
    try {
      const hasNonAscii = Array.from(v).some((ch) => ch.codePointAt(0)! > 127);
      if (hasNonAscii) {
        const u = new URL(`http://${v}`);
        // u.hostname já vem em ASCII/punycode
        if (u.hostname) v = u.hostname.toLowerCase();
      }
    } catch { /* mantém v como está — validação abaixo pegará o erro */ }
    return v;
  }, []);

  const validateDomain = useCallback((raw: string): { value: string; error: string | null } => {
    const value = normalizeDomain(raw);
    if (!value) {
      return {
        value,
        error: "Informe o domínio do site oficial da empresa (ex.: natura.com.br). A busca é feita por domínio — o LinkedIn sozinho não basta.",
      };
    }
    if (/(^|\.)linkedin\.com$/i.test(value)) {
      return {
        value,
        error: "Use o domínio do site oficial (ex.: natura.com.br), não a URL de uma rede social.",
      };
    }
    if (/(^|\.)(facebook|instagram|twitter|x|tiktok|youtube)\.com$/i.test(value)) {
      return {
        value,
        error: "Use o domínio do site oficial (ex.: natura.com.br), não a URL de uma rede social.",
      };
    }
    // Aceita rótulos ASCII e punycode (xn--…). IDN já foi convertido no normalize.
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(value)) {
      return { value, error: "Formato inválido. Use apenas o domínio (ex.: natura.com.br)." };
    }
    if (value.length > 253) return { value, error: "Domínio muito longo." };
    return { value, error: null };
  }, [normalizeDomain]);

  const normalizeLinkedinCompanyUrl = useCallback((input: string): string => {
    let v = (input ?? "").trim();
    if (!v) return "";
    // Remove protocolo + www + qualquer subdomínio locale (br., pt., de., www2., etc.)
    v = v.replace(/^https?:\/\//i, "");
    v = v.replace(/^([a-z0-9-]+\.)*(?=linkedin\.com\/)/i, "");
    // Remove query/hash/trailing slash
    v = v.split("?")[0].split("#")[0].replace(/\/+$/, "");
    // Se o usuário colou um path extra tipo /company/natura/about/posts,
    // reduz para linkedin.com/<tipo>/<slug>
    const m = v.match(/^linkedin\.com\/(company|school|showcase)\/([^/?#]+)/i);
    if (m) v = `linkedin.com/${m[1].toLowerCase()}/${m[2]}`;
    return v.toLowerCase();
  }, []);

  const validateLinkedinCompanyUrl = useCallback((raw: string): { value: string; error: string | null } => {
    const value = normalizeLinkedinCompanyUrl(raw);
    if (!value) return { value, error: null }; // opcional — apenas referência
    // Aceita slugs unicode (empresas com nomes acentuados) além de ASCII
    if (!/^linkedin\.com\/(company|school|showcase)\/[\p{L}\p{N}\-_.%]+$/u.test(value)) {
      return {
        value,
        error: "Use a URL da página da empresa no LinkedIn (ex.: linkedin.com/company/natura).",
      };
    }
    return { value, error: null };
  }, [normalizeLinkedinCompanyUrl]);

  const applyExample = useCallback(() => {
    setDomain(EXAMPLE_DOMAIN);
    setLinkedinCompanyUrl(EXAMPLE_LINKEDIN);
    setDomainError(null);
    setLinkedinError(null);
  }, []);

  const preencherComHistorico = (h: DMHistoryEntry) => {
    setDomain(h.domain);
    setLinkedinCompanyUrl(h.linkedin ?? "");
    setDomainError(null);
    setLinkedinError(null);
  };

  // Sessão mais recente — usada apenas como fallback para `activeSessionId`.
  // O histórico completo (paginado + filtros) vive dentro de `<SessionsPanel />`.
  const { data: latestSessions = [], refetch: refetchSessions } = useQuery({
    queryKey: ["lusha-sessions", "latest"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lusha_search_sessions")
        .select("id, company_name, departments_requested, departments_mapped, total_found, status, error_message, created_at")
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data ?? []) as LushaSession[];
    },
  });

  // Contatos da sessão mais recente (ou da última busca)
  const activeSessionId = lastResult?.session_id ?? latestSessions[0]?.id ?? null;

  const { data: contacts = [], isLoading: loadingContacts } = useQuery({
    queryKey: ["lusha-contacts", activeSessionId],
    enabled: !!activeSessionId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lusha_contacts")
        .select("id, full_name, job_title, department_pt, linkedin_url, enrichment_status, created_at, session_id")
        .eq("session_id", activeSessionId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as LushaContact[];
    },
  });

  // ── Countdown do rate limit (decrementa 1s a 1s) ──
  useEffect(() => {
    if (rateLimitCountdown == null || rateLimitCountdown <= 0) return;
    const id = setInterval(() => {
      setRateLimitCountdown((prev) => (prev == null ? null : prev <= 1 ? null : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [rateLimitCountdown]);

  // ── Cancela a busca em andamento ──
  const cancelSearch = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const dmMutation = useMutation({
    mutationFn: async () => {
      // Guardas de UX — feedback imediato antes de bater na edge.
      // A edge continua sendo a autoridade (valida no servidor); isto aqui é
      // apenas conveniência para evitar 400 previsível.
      const rawDomain = (domain ?? "").trim();
      if (!rawDomain) {
        const msg = "Informe o domínio do site oficial da empresa (ex.: natura.com.br). A busca é feita por domínio — o LinkedIn sozinho não basta.";
        setDomainError(msg);
        toast({ title: "Domínio obrigatório", description: msg, variant: "destructive" });
        throw new Error(msg);
      }
      if (/(?:^|[./])(?:linkedin|facebook|instagram|twitter|x|tiktok|youtube)\.com(?:[/?#]|$)/i.test(rawDomain)) {
        const msg = "Use o domínio do site oficial (ex.: natura.com.br), não a URL de uma rede social.";
        setDomainError(msg);
        toast({ title: "Domínio inválido", description: msg, variant: "destructive" });
        throw new Error(msg);
      }

      const d = validateDomain(domain);
      const l = validateLinkedinCompanyUrl(linkedinCompanyUrl);
      setDomainError(d.error);
      setLinkedinError(l.error);
      if (d.error) throw new Error(d.error);
      if (l.error) throw new Error(l.error);
      if (d.value !== domain) setDomain(d.value);
      if (l.value !== linkedinCompanyUrl) setLinkedinCompanyUrl(l.value);

      // Setup abort + timing
      const controller = new AbortController();
      abortRef.current = controller;
      const startedAt = Date.now();
      searchStartedAtRef.current = startedAt;
      setSearchElapsedMs(0);

      // Sequência de fases granulares — atualiza em tempo real enquanto a Lusha responde
      setSearchPhase("queued");
      setSearchProgress(8);
      setSearchStatusMsg("Enfileirando requisição...");

      // Registra o evento "queued" no histórico já com id — as fases seguintes
      // atualizam o mesmo registro para que outros dispositivos acompanhem.
      currentHistoryIdRef.current = await startHistory({
        domain: d.value,
        linkedin: l.value || null,
      });

      const phaseTimers: number[] = [];
      phaseTimers.push(window.setTimeout(() => {
        setSearchPhase("processing");
        setSearchStatusMsg("Autenticando com o Oráculo...");
        setSearchProgress(22);
        void updateHistory(currentHistoryIdRef.current, {
          status: "processing",
          startedAt: new Date(startedAt).toISOString(),
        });
      }, 250));
      phaseTimers.push(window.setTimeout(() => {
        setSearchStatusMsg("Resolvendo empresa pelo domínio...");
        setSearchProgress(38);
      }, 900));
      phaseTimers.push(window.setTimeout(() => {
        setSearchStatusMsg("Buscando decisores (Decision Makers V3)...");
        setSearchProgress(55);
      }, 2200));
      phaseTimers.push(window.setTimeout(() => {
        setSearchStatusMsg("Recebendo resposta e normalizando dados...");
        setSearchProgress(72);
      }, 4500));
      phaseTimers.push(window.setTimeout(() => {
        setSearchStatusMsg("Persistindo contatos no banco...");
        setSearchProgress(85);
      }, 7500));

      const progressTimer = window.setInterval(() => {
        setSearchProgress((p) => (p < 92 ? p + Math.max(0.5, (93 - p) / 20) : p));
        if (searchStartedAtRef.current != null) {
          setSearchElapsedMs(Date.now() - searchStartedAtRef.current);
        }
      }, 200);

      const cleanup = () => {
        phaseTimers.forEach(clearTimeout);
        clearInterval(progressTimer);
      };

      try {
        // ── Chamada com AbortSignal REAL: cancela a requisição HTTP no servidor ──
        // Usamos fetch direto (em vez de supabase.functions.invoke) porque a v2
        // do client não propaga o signal para o transport subjacente de forma
        // confiável, o que fazia o "cancelar" ser apenas cosmético.
        const { data: sess } = await supabase.auth.getSession();
        const jwt = sess?.session?.access_token;
        if (!jwt) throw new Error("Sessão expirada. Faça login novamente.");

        const fnUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lusha-decision-makers`;
        const resp = await fetch(fnUrl, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${jwt}`,
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            domains: [d.value],
            company_linkedin_url: l.value || null,
          }),
        });

        if (!resp.ok) {
          let retryAfter: number | null = null;
          let friendly: string | null = null;
          try {
            const body = await resp.clone().json();
            if (body?.retry_after_seconds != null) retryAfter = Number(body.retry_after_seconds);
            if (body?.error?.code === "lusha_rate_limited") friendly = body?.error?.message ?? null;
            else if (body?.error?.message) friendly = body.error.message;
            else if (body?.error) friendly = typeof body.error === "string" ? body.error : null;
          } catch { /* ignora parse */ }

          if (resp.status === 429 || retryAfter != null) {
            const wait = retryAfter ?? 60;
            const err = new Error(friendly ?? `Limite de requisições atingido. Aguarde ${wait}s antes de tentar novamente.`);
            (err as unknown as { rateLimit: number }).rateLimit = wait;
            throw err;
          }
          if (resp.status === 401) {
            throw new Error(friendly ?? "Sessão expirada. Faça login novamente.");
          }
          if (resp.status === 503) {
            throw new Error(friendly ?? "Serviço temporariamente indisponível.");
          }
          throw new Error(friendly ?? `Erro ${resp.status} ao consultar o Oráculo.`);
        }

        const data = (await resp.json()) as DMResponse;
        return data;
      } catch (err) {
        // AbortError do fetch → normaliza para o mesmo formato do cancel
        if ((err as { name?: string })?.name === "AbortError") {
          const cancelErr = new Error("cancelled_by_user");
          (cancelErr as unknown as { cancelled: boolean }).cancelled = true;
          throw cancelErr;
        }
        throw err;
      } finally {
        cleanup();
        abortRef.current = null;
      }
    },
    onSuccess: (data) => {
      setDmResults(data.results ?? []);
      setDmRequestId(data.requestId ?? null);
      setRevealedData({});
      setRevealingIds(new Set());
      setSearchPhase("done");
      setSearchProgress(100);
      const total = data.totalDecisionMakers ?? 0;
      setSearchStatusMsg(`${total} decisor(es) localizado(s).`);
      const elapsed = searchStartedAtRef.current ? Date.now() - searchStartedAtRef.current : 0;
      updateHistory(currentHistoryIdRef.current, {
        status: "done",
        total,
        message: null,
        startedAt: new Date(searchStartedAtRef.current ?? Date.now()).toISOString(),
      });
      void notifyLongSearch({ domain, status: "done", elapsedMs: elapsed, total, historyId: currentHistoryIdRef.current });
      currentHistoryIdRef.current = null;
      toast({
        title: "Decisores encontrados",
        description: `${total} decisor(es) localizado(s) — 0 créditos consumidos.`,
      });

    },
    onError: (err: unknown) => {
      const cancelled = (err as { cancelled?: boolean })?.cancelled === true;
      const msg = err instanceof Error ? err.message : String(err);
      const wait = (err as { rateLimit?: number })?.rateLimit;

      if (cancelled) {
        setSearchPhase("cancelled");
        setSearchProgress(100);
        setSearchStatusMsg("Busca cancelada pelo usuário.");
        updateHistory(currentHistoryIdRef.current, {
          status: "cancelled",
          total: 0,
          message: "Cancelada pelo usuário",
          startedAt: new Date(searchStartedAtRef.current ?? Date.now()).toISOString(),
        });
        const elapsedCancel = searchStartedAtRef.current ? Date.now() - searchStartedAtRef.current : 0;
        void notifyLongSearch({ domain, status: "cancelled", elapsedMs: elapsedCancel, historyId: currentHistoryIdRef.current });
        currentHistoryIdRef.current = null;
        toast({ title: "Busca cancelada", description: "Você pode iniciar uma nova busca a qualquer momento." });
        return;
      }

      setSearchPhase("failed");
      setSearchProgress(100);
      setSearchStatusMsg(msg);
      const elapsedFail = searchStartedAtRef.current ? Date.now() - searchStartedAtRef.current : 0;
      updateHistory(currentHistoryIdRef.current, {
        status: "failed",
        total: 0,
        message: msg,
        startedAt: new Date(searchStartedAtRef.current ?? Date.now()).toISOString(),
      });
      void notifyLongSearch({ domain, status: "failed", elapsedMs: elapsedFail, message: msg, historyId: currentHistoryIdRef.current });
      currentHistoryIdRef.current = null;

      if (wait) {
        setRateLimitCountdown(wait);
        toast({
          title: "Limite de requisições do Oráculo",
          description: `${msg} Você poderá tentar novamente em ${wait}s.`,
          variant: "destructive",
        });
      } else {
        toast({ title: "Erro na busca por domínio", description: msg, variant: "destructive" });
      }
    },
  });

  // ── Processador do auto-retry: dispara o próximo item da fila quando livre ──
  useEffect(() => {
    if (!autoRetryEnabled) return;
    if (autoRetryQueue.length === 0) return;
    if (dmMutation.isPending) return;
    if (rateLimitCountdown != null && rateLimitCountdown > 0) return;
    const nextDomain = autoRetryQueue.find((d) => !autoRetryAttemptedRef.current.has(d));
    if (!nextDomain) return;
    // pequeno delay para o state settlar: tudo roda na continuacao, sem cascata
    const t = setTimeout(() => {
      // marca como tentado e remove da fila antes de disparar (evita loop)
      autoRetryAttemptedRef.current.add(nextDomain);
      setAutoRetryQueue((q) => q.filter((d) => d !== nextDomain && !autoRetryAttemptedRef.current.has(d)));
      setDomain(nextDomain);
      setLinkedinCompanyUrl("");
      setDomainError(null);
      setLinkedinError(null);
      toast({
        title: "Auto-retry",
        description: `Reprocessando "${nextDomain}"…`,
      });
      dmMutation.mutate();
    }, 150);
    return () => clearTimeout(t);
  }, [autoRetryEnabled, autoRetryQueue, dmMutation.isPending, rateLimitCountdown, dmMutation, setAutoRetryQueue]);

  // ── Hidratação: carrega emails/telefones já persistidos em lusha_contacts ──
  useEffect(() => {
    if (!dmResults || dmResults.length === 0) return;
    const allDMs = dmResults.flatMap((r) => r.decisionMakers);
    const linkedinUrls = allDMs.map((dm) => dm.linkedin).filter(Boolean);
    if (linkedinUrls.length === 0) return;

    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("lusha_contacts")
        .select("linkedin_url, email, phone_formatted, phone_raw, has_email, has_phone, enrichment_status, company_linkedin_url")
        .in("linkedin_url", linkedinUrls);
      if (cancelled || error || !data) return;

      const byUrl = new Map(data.map((row) => [row.linkedin_url, row]));
      const hydrated: Record<string, { emails: { email: string; type: string | null }[]; phones: { number: string; type: string | null }[]; error?: string }> = {};
      let companyLinkedinFromDB: string | null = null;
      for (const dm of allDMs) {
        const row = byUrl.get(dm.linkedin);
        if (!row) continue;
        if (!companyLinkedinFromDB && row.company_linkedin_url) {
          companyLinkedinFromDB = row.company_linkedin_url;
        }
        const emails = row.email ? [{ email: row.email, type: null }] : [];
        const phones = row.phone_formatted || row.phone_raw
          ? [{ number: row.phone_formatted ?? row.phone_raw!, type: null }]
          : [];
        if (emails.length > 0 || phones.length > 0) {
          hydrated[dm.id] = { emails, phones };
        }
      }
      if (Object.keys(hydrated).length > 0) {
        setRevealedData((prev) => ({ ...hydrated, ...prev }));
      }
      // Preenche o campo de LinkedIn da empresa se estiver vazio na UI
      if (companyLinkedinFromDB) {
        setLinkedinCompanyUrl((prev) => prev.trim() ? prev : companyLinkedinFromDB!);
      }
    })();
    return () => { cancelled = true; };
  }, [dmResults]);

  const handleReveal = useRevelarDecisor({
    requestId: dmRequestId,
    organizationId: activeOrgId,
    revelando: revealingIds,
    jaRevelado: revealedData,
    onRevelado: useCallback((id: string, dado: {
      emails: { email: string; type: string | null }[];
      phones: { number: string; type: string | null }[];
      error?: string;
    }) => {
      setRevealedData((prev) => ({ ...prev, [id]: dado }));
    }, []),
    onRevelando: useCallback((id: string, ativo: boolean) => {
      setRevealingIds((prev) => {
        const next = new Set(prev);
        if (ativo) next.add(id); else next.delete(id);
        return next;
      });
    }, []),
  });

  const canSearchDomain = useMemo(() => {
    if (dmMutation.isPending) return false;
    if (rateLimitCountdown != null && rateLimitCountdown > 0) return false;
    const d = validateDomain(domain);
    if (d.error) return false;
    const l = validateLinkedinCompanyUrl(linkedinCompanyUrl);
    if (l.error) return false;
    return true;
  }, [domain, linkedinCompanyUrl, dmMutation.isPending, rateLimitCountdown, validateDomain, validateLinkedinCompanyUrl]);

  // ── Atalho global: Ctrl/Cmd+Enter dispara a busca por domínio quando válida ──
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== "Enter") return;
      // Ignora se foco estiver em textarea/select (permite Enter normal em inputs)
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "textarea" || tag === "select") return;
      if (!canSearchDomain) return;
      e.preventDefault();
      dmMutation.mutate();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [canSearchDomain, dmMutation]);

  const seniorityBadge = (s: string) => {
    const key = (s || "").toLowerCase();
    if (key.includes("c") && (key.includes("suite") || key.includes("level") || key === "cxo"))
      return "bg-primary/15 text-primary-text border-primary/40";
    if (key.includes("vp") || key.includes("vice")) return "bg-info/15 text-info-text border-info/40";
    if (key.includes("director") || key.includes("head")) return "bg-success/15 text-success-text border-success/40";
    if (key.includes("manager")) return "bg-warning/15 text-warning-text border-warning/40";
    return "bg-muted text-muted-foreground border-border/50";
  };

  const searchMutation = useMutation({
    mutationFn: async () => {
      const departments = Array.from(selectedDepts);
      const { data, error } = await supabase.functions.invoke<SearchResponse>("lusha-search", {
        body: {
          company_name: companyName.trim(),
          departments,
          session_size: 20,
          // Sem a organizacao ativa a busca paga cai na primeira organizacao
          // do usuario e a sessao fica na conta errada (A-017).
          ...(activeOrgId ? { organization_id: activeOrgId } : {}),
        },
      });
      if (error) throw error;
      return data as SearchResponse;
    },
    onSuccess: (data) => {
      setLastResult(data);
      setCookieAlert(null);
      toast({
        title: "Busca concluída",
        description: `${data.total_found} decisor(es) encontrado(s) em ${data.departments_searched.length} departamento(s).`,
      });
      queryClient.invalidateQueries({ queryKey: ["lusha-sessions"] });
      refetchSessions();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cookie/i.test(msg) || /503/.test(msg)) {
        setCookieAlert("A conexão com o Oráculo está indisponível (credencial expirada ou ausente). Atualize a configuração de credenciais.");
      }
      toast({
        title: "Erro na busca",
        description: msg,
        variant: "destructive",
      });
    },
  });

  const canSearch = companyName.trim().length > 0 && selectedDepts.size > 0 && !searchMutation.isPending;

  const totalSelected = selectedDepts.size;

  function toggleDept(name: string, checked: boolean) {
    setSelectedDepts((prev) => {
      const next = new Set(prev);
      if (checked) next.add(name);
      else next.delete(name);
      return next;
    });
  }

  const groupsMemo = useMemo(() => DEPT_GROUPS, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Users2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Oráculo</h1>
            <p className="text-sm text-muted-foreground">
              Busca gratuita de decisores por empresa e departamento
            </p>
          </div>
        </div>
      </div>

      {/* P1-7: Banner de saúde do cookie Lusha (self-hosted vault) */}
      <LushaCookieHealthBanner />

      {/* Banner de alerta de cookie */}
      {cookieAlert && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4"
        >
          <AlertTriangle className="h-5 w-5 text-warning-text shrink-0 mt-0.5" />
          <div className="flex-1 text-sm">
            <p className="font-medium text-warning-text">Conexão com o Oráculo indisponível</p>
            <p className="text-warning-text/80 mt-0.5">{cookieAlert}</p>
          </div>
        </div>
      )}

      {/* Busca por domínio (decisores) */}
      <CardNovaBusca
        domain={domain}
        setDomain={setDomain}
        domainError={domainError}
        setDomainError={setDomainError}
        linkedinCompanyUrl={linkedinCompanyUrl}
        setLinkedinCompanyUrl={setLinkedinCompanyUrl}
        linkedinError={linkedinError}
        setLinkedinError={setLinkedinError}
        copiedLinkedin={copiedLinkedin}
        setCopiedLinkedin={setCopiedLinkedin}
        setRevealedData={setRevealedData}
        validateDomain={validateDomain}
        validateLinkedinCompanyUrl={validateLinkedinCompanyUrl}
        applyExample={applyExample}
        canSearchDomain={canSearchDomain}
        dmMutation={dmMutation}
        searchPhase={searchPhase}
        searchProgress={searchProgress}
        searchStatusMsg={searchStatusMsg}
        searchElapsedMs={searchElapsedMs}
        cancelSearch={cancelSearch}
        rateLimitCountdown={rateLimitCountdown}
        dmResults={dmResults}
        revealingIds={revealingIds}
        revealedData={revealedData}
        handleReveal={handleReveal}
        seniorityBadge={seniorityBadge}
        recentDuplicate={recentDuplicate}
        avgDurationByDomain={avgDurationByDomain}
        setHighlightedHistoryId={setHighlightedHistoryId}
        setResultsTab={setResultsTab}
        setDetailsModal={setDetailsModal}
        historico={
          <HistoricoDeBuscasCard
            dmHistory={dmHistory}
            filteredHistory={filteredHistory}
            avgDurationByDomain={avgDurationByDomain}
            historyQ={historyQ}
            setHistoryQ={setHistoryQ}
            historyStatus={historyStatus}
            setHistoryStatus={setHistoryStatus}
            historyFrom={historyFrom}
            setHistoryFrom={setHistoryFrom}
            historyTo={historyTo}
            setHistoryTo={setHistoryTo}
            filtrosAtivos={filtrosAtivos}
            limparFiltros={limparFiltros}
            exportHistoryCsv={() => exportHistoryCsv(downloadCSV)}
            autoRetryEnabled={autoRetryEnabled}
            setAutoRetryEnabled={setAutoRetryEnabled}
            autoRetryQueue={autoRetryQueue}
            browserNotifPermission={browserNotifPermission}
            requestBrowserNotifPermission={requestBrowserNotifPermission}
            onAbrirPreferencias={() => setPrefsOpen(true)}
            onLimparHistorico={clearHistory}
            onExcluirEntrada={setConfirmDeleteId}
            onRetomar={preencherComHistorico}
            onReprocessar={(h) => {
              preencherComHistorico(h);
              setTimeout(() => dmMutation.mutate(), 0);
            }}
            buscaEmAndamento={dmMutation.isPending}
            rateLimitCountdown={rateLimitCountdown}
            highlightedHistoryId={highlightedHistoryId}
          />
        }
      />

      {/* Card de busca */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-4 w-4 text-primary" />
            Nova busca
          </CardTitle>
          <CardDescription>
            Selecione a empresa alvo e um ou mais departamentos para localizar decisores.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Empresa */}
          <div className="space-y-2">
            <Label htmlFor="lusha-company">Nome da empresa</Label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="lusha-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex: Nestlé, Ambev, Lactalis..."
                className="pl-9"
                disabled={searchMutation.isPending}
              />
            </div>
          </div>

          {/* Departamentos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Departamentos {totalSelected > 0 && <span className="text-muted-foreground font-normal">({totalSelected} selecionado{totalSelected > 1 ? "s" : ""})</span>}</Label>
              {totalSelected > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDepts(new Set())}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Limpar seleção
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groupsMemo.map((group) => (
                <div
                  key={group.label}
                  className="rounded-xl border border-border/50 bg-background/40 p-3 space-y-2"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="space-y-1.5">
                    {group.items.map((item) => {
                      const id = `dept-${item}`;
                      const checked = selectedDepts.has(item);
                      return (
                        <label
                          key={item}
                          htmlFor={id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                        >
                          <Checkbox
                            id={id}
                            checked={checked}
                            onCheckedChange={(c) => toggleDept(item, c === true)}
                            disabled={searchMutation.isPending}
                          />
                          <span className="text-sm">{item}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ação */}
          <div className="flex items-center justify-end gap-3">
            <Button
              onClick={() => searchMutation.mutate()}
              disabled={!canSearch}
              className="min-w-[180px]"
            >
              {searchMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Buscando decisores...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Buscar Decisores
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Resultados / Histórico */}
      <Tabs value={resultsTab} onValueChange={(v) => setResultsTab(v as "oracle" | "results" | "history" | "credits")} className="space-y-4">
        <TabsList>
          {oracleV2Enabled && (
            <TabsTrigger value="oracle" className="gap-2">
              <Sparkles className="h-4 w-4" /> Oracle v2 <Badge variant="secondary" className="ml-1">grátis</Badge>
            </TabsTrigger>
          )}
          <TabsTrigger value="results" className="gap-2">
            <Users2 className="h-4 w-4" /> Resultados (Lusha pago)
            {contacts.length > 0 && (
              <Badge variant="secondary" className="ml-1">{contacts.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" /> Histórico
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="credits" className="gap-2">
              <Coins className="h-4 w-4" /> Consumo
            </TabsTrigger>
          )}
        </TabsList>

        {oracleV2Enabled && (
          <TabsContent value="oracle">
            <OracleV2ErrorBoundary>
              <OracleV2Panel />
            </OracleV2ErrorBoundary>
          </TabsContent>
        )}

          <TabsContent value="results">
            <ResultadosDaBuscaTab
              lastResult={lastResult}
              activeSessionId={activeSessionId}
              loadingContacts={loadingContacts}
              contacts={contacts}
            />
          </TabsContent>

        <TabsContent value="history">
          <SessionsPanel />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="credits" className="space-y-4">
            <OrgCreditBudgetCard />
            <LushaCreditUsagePanel />
          </TabsContent>
        )}
      </Tabs>

      {/* Confirmação de exclusão de item do histórico */}
      <AlertDialog open={!!confirmDeleteId} onOpenChange={(o) => !o && setConfirmDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover entrada do histórico?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é permanente. A entrada será removida em todos os seus dispositivos e não poderá ser recuperada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const id = confirmDeleteId;
                setConfirmDeleteId(null);
                if (id) void deleteHistoryEntry(id);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Preferências de notificações */}
      <PreferenciasDeNotificacoesDialog
        open={prefsOpen}
        onOpenChange={setPrefsOpen}
        notifPrefs={notifPrefs}
        setNotifPrefs={setNotifPrefs}
        browserNotifPermission={browserNotifPermission}
        requestBrowserNotifPermission={requestBrowserNotifPermission}
      />

      <DetailsModal state={detailsModal} onClose={() => setDetailsModal(null)} />
    </div>
  );
};

export default LushaIntelligenceView;

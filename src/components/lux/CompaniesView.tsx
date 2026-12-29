import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { useAcaoDeAtalho } from "@/lib/acaoDeAtalho";
import { mensagemDeErro } from "@/lib/mensagensDeErro";
import { usePersistedFilters } from "@/hooks/usePersistedFilters";
import { useDemo } from "@/contexts/demo-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { DEMO_COMPANIES_FULL } from "@/lib/demoData";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { AddCompanyDialog } from "@/components/lux/AddCompanyDialog";
import { ImportCompaniesDialog } from "@/components/lux/companies/ImportCompaniesDialog";
import { EditCompanyDialog } from "@/components/lux/EditCompanyDialog";
import { Building2, Download, X, Loader2, Trash2, Sparkles, HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompanyDetailModal } from "@/components/lux/CompanyDetailModal";
import { CompanyFilters, CompanyFiltersState } from "@/components/lux/CompanyFilters";
import { getScoreRange, getCity, lifecycleLabel, type LifecycleStage, type ScoreRange } from "@/components/lux/company-filters-utils";
import { CompanyPagination } from "@/components/lux/CompanyPagination";
import { EmptyState } from "@/components/lux/EmptyState";
import { ViewSkeleton } from "@/components/lux/ViewSkeleton";
import { DataError } from "@/components/lux/DataError";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { db, ensureSameOrg, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { CompanyTableRow } from "./companies/CompanyTableRow";
import { LifecycleFunnel } from "./companies/LifecycleFunnel";
import { aplicaFiltrosServidor, COLUNA_ORDENACAO } from "./companies/companyListFilters";
import { useCan } from "@/hooks/usePermissions";
import { useConfirm } from "@/hooks/confirm-context";
import { useCnpjEnrich } from "@/hooks/useCnpjEnrich";
import { camposDoEnriquecimento } from "@/lib/cnpjEnrichPatch";
import { contagensDeLinhas, lerContagens, soDigitos, type ContagensDeEmpresas } from "@/lib/companyFacets";
import { registrarDiagnostico } from "@/lib/registrarDiagnostico";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Company {
  id: string;
  name: string;
  sector: string;
  location: string;
  ipcScore: number;
  source: string;
  website?: string;
  employees: string;
  revenue: string;
  email?: string;
  phone?: string;
  enriched: boolean;
  starred: boolean;
  version: number;
  organization_id?: string | null;
  visibility?: string | null;
  /** Item 29: estagio derivado pelo banco; nulo so para empresa antiga. */
  lifecycleStage?: LifecycleStage;
<<<<<<< HEAD
  /** E101: entra na lista para o filtro "Sem CNPJ" funcionar. */
  cnpj?: string | null;}
=======
  /** E101: CNPJ cru (14 digitos) ou nulo quando a empresa ainda nao tem. */
  cnpj?: string | null;
}
>>>>>>> refs/tmp/pr825

/** Colunas que a tabela realmente exibe (etapa 248) — sem `raw_data`. */
const COLUNAS_LISTA =
  "id, name, sector, location, ipc_score, source, website, employees, revenue, email, phone, enriched, starred, version, organization_id, visibility, lifecycle_stage, cnpj" as const;

const ITENS_POR_PAGINA = 20;

/** Lotes da exportação CSV: o servidor corta respostas grandes sem avisar. */
const LOTE_EXPORTACAO = 1_000;
const MAX_LOTES_EXPORTACAO = 50;

interface EmpresaDb {
  id: string;
  name: string;
  sector: string | null;
  location: string | null;
  ipc_score: number | null;
  source: string;
  website: string | null;
  employees: string | null;
  revenue: number | null;
  email: string | null;
  phone: string | null;
  enriched: boolean | null;
  starred: boolean | null;
  version: number;
  organization_id: string;
  visibility: string | null;
  lifecycle_stage: string | null;
  cnpj: string | null;
}

const mapeiaEmpresa = (c: EmpresaDb): Company => ({
  id: c.id, name: c.name, sector: c.sector ?? "—", location: c.location ?? "—",
  ipcScore: c.ipc_score ?? 0, source: c.source, website: c.website ?? undefined,
  employees: c.employees ?? "—", revenue: c.revenue?.toString() ?? "—", email: c.email ?? undefined,
  phone: c.phone ?? undefined, enriched: c.enriched ?? false, starred: c.starred ?? false,
  version: c.version, organization_id: c.organization_id ?? null,
  visibility: c.visibility ?? null,
  lifecycleStage: (c.lifecycle_stage ?? "lead") as LifecycleStage,
  cnpj: c.cnpj ?? null,
});

/**
 * E101: "sem CNPJ" aceita nulo, vazio e o que não tiver 14 dígitos — a
 * migration `20261202060000` já anulou o que sobrava fora do padrão, mas o
 * dado de demonstração vem mascarado (`12.345.678/0001-90`).
 */
export const semCnpj = (cnpj: string | null | undefined): boolean =>
  (cnpj ?? "").replace(/\D/g, "").length !== 14;

/** Linha lida para o enriquecimento em massa por CNPJ (A-113). */
interface EmpresaParaEnriquecer {
  id: string;
  cnpj: string | null;
  sector: string | null;
  location: string | null;
  email: string | null;
  phone: string | null;
  employees: string | null;
  version: number;
}

interface PaginaEmpresas {
  linhas: Company[];
  total: number;
}

/**
 * Mesmo filtro e ordenação, em memória. Usado SÓ no modo demonstração, onde a
 * lista é uma constante do pacote e não existe servidor para consultar.
 */
function filtraEmMemoria(
  empresas: Company[],
  filtros: CompanyFiltersState,
  busca: string,
  sortBy: "score" | "name" | "sector",
  sortDir: "asc" | "desc",
): Company[] {
  const s = busca.toLowerCase();
  const resultado = empresas.filter((c) => {
    const matchSearch = !s || c.name.toLowerCase().includes(s) || c.sector.toLowerCase().includes(s) || c.location.toLowerCase().includes(s) || (c.email && c.email.toLowerCase().includes(s));
    const matchSector = filtros.selectedSectors.size === 0 || filtros.selectedSectors.has(c.sector);
    const matchLocation = filtros.selectedLocations.size === 0 || filtros.selectedLocations.has(getCity(c.location));
    const matchSource = filtros.selectedSources.size === 0 || filtros.selectedSources.has(c.source);
    const matchStatus = filtros.selectedStatus.size === 0 || (filtros.selectedStatus.has("enriched") && c.enriched) || (filtros.selectedStatus.has("pending") && !c.enriched);
    const matchScore = filtros.selectedScores.size === 0 || filtros.selectedScores.has(getScoreRange(c.ipcScore));
    const etapas = filtros.selectedStages;
    const matchStage = !etapas || etapas.size === 0 || etapas.has(c.lifecycleStage ?? "lead");
    const matchFavorito = !filtros.onlyFavorites || c.starred;
<<<<<<< HEAD
    // E101: mesma regra do servidor - 14 digitos contam como CNPJ presente.
    const matchSemCnpj = !filtros.onlyWithoutCnpj || soDigitos(c.cnpj).length !== 14;
=======
    const matchSemCnpj = !filtros.onlyWithoutCnpj || semCnpj(c.cnpj);
>>>>>>> refs/tmp/pr825
    return matchSearch && matchSector && matchLocation && matchSource && matchStatus && matchScore && matchStage && matchFavorito && matchSemCnpj;
  });
  resultado.sort((a, b) => {
    let cmp = 0;
    if (sortBy === "score") cmp = a.ipcScore - b.ipcScore;
    else if (sortBy === "name") cmp = a.name.localeCompare(b.name);
    else if (sortBy === "sector") cmp = a.sector.localeCompare(b.sector);
    return sortDir === "desc" ? -cmp : cmp;
  });
  return resultado;
}

/** Assinatura estável dos filtros, para a chave de cache da página. */
const assinaturaFiltros = (filtros: CompanyFiltersState, busca: string) => ({
  busca,
  setores: Array.from(filtros.selectedSectors).sort(),
  locais: Array.from(filtros.selectedLocations).sort(),
  fontes: Array.from(filtros.selectedSources).sort(),
  situacao: Array.from(filtros.selectedStatus).sort(),
  semCnpj: filtros.onlyWithoutCnpj === true,
  notas: Array.from(filtros.selectedScores).sort(),
  etapas: Array.from(filtros.selectedStages ?? []).sort(),
  somenteFavoritos: filtros.onlyFavorites === true,
  semCnpj: filtros.onlyWithoutCnpj === true,
});

export const CompaniesView = () => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const { toast } = useToast();
  const canDelete = useCan("companies", "delete");
  const canCreate = useCan("companies", "create");
  const [filters, setFilters, resetFilters] = usePersistedFilters<CompanyFiltersState>("companies", {
    search: "", selectedSectors: new Set(), selectedLocations: new Set(),
    selectedSources: new Set(),     selectedStatus: new Set(), selectedScores: new Set(), selectedStages: new Set(),
    onlyFavorites: false,
    onlyWithoutCnpj: false,
  });
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editCompany, setEditCompany] = useState<Company | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [sortBy, setSortBy] = useState<"score" | "name" | "sector">("score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [isExporting, setIsExporting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkEnriching, setIsBulkEnriching] = useState(false);
  const [progressoEnriquecimento, setProgressoEnriquecimento] =
    useState<{ feitas: number; total: number } | null>(null);
  const { enrich: enrichCnpj } = useCnpjEnrich();
  const queryClient = useQueryClient();
  const itemsPerPage = ITENS_POR_PAGINA;

  // A busca vai para o servidor; sem atraso sairia uma consulta por tecla.
  const [buscaServidor, setBuscaServidor] = useState(filters.search);
  useEffect(() => {
    const id = setTimeout(() => setBuscaServidor(filters.search), 300);
    return () => clearTimeout(id);
  }, [filters.search]);

  // Filtro, busca ou ordenacao nova sempre volta para a primeira pagina.
  const [currentPage, setCurrentPage] = useResetOnChange(
    `${sortBy}|${sortDir}|${assinaturaFiltros(filters, buscaServidor)}`,
    1,
  );

  // A-106: as contagens do painel vêm agrupadas do banco. Antes a tela baixava
  // uma amostra de 5.000 empresas e contava no navegador — acima disso os
  // números ao lado de cada filtro ficavam errados (e a tela avisava, mas o
  // número errado continuava lá).
  const { data: facetas } = useQuery<ContagensDeEmpresas>({
    queryKey: ["companies-facets", isDemoMode, activeOrgId],
    queryFn: isDemoMode
      ? () =>
          contagensDeLinhas(
            (DEMO_COMPANIES_FULL as unknown as Company[]).map((c) => ({
              sector: c.sector,
              location: c.location,
              source: c.source,
              enriched: c.enriched,
              ipcScore: c.ipcScore,
              lifecycleStage: c.lifecycleStage ?? "lead",
            })),
          )
      : async () => {
          const { data, error } = await supabase.rpc("company_facet_counts", {
            p_org_id: activeOrgId!,
          });
          if (error) throw error;
          return lerContagens(data);
        },
    staleTime: 60_000,
    enabled: isDemoMode || !!activeOrgId,
  });

  const inicio = (currentPage - 1) * itemsPerPage;
  const chaveLista = useMemo(
    () => ["companies-list", isDemoMode, activeOrgId, currentPage, sortBy, sortDir, assinaturaFiltros(filters, buscaServidor)],
    [isDemoMode, activeOrgId, currentPage, sortBy, sortDir, filters, buscaServidor],
  );

  const { data: pagina, isLoading, isFetching, error: companiesError, refetch } = useQuery<PaginaEmpresas>({
    queryKey: chaveLista,
    queryFn: isDemoMode
      ? () => {
          const todas = filtraEmMemoria(DEMO_COMPANIES_FULL as unknown as Company[], filters, buscaServidor, sortBy, sortDir);
          return { linhas: todas.slice(inicio, inicio + itemsPerPage), total: todas.length };
        }
      : async () => {
          const consulta = db.from("companies").select(COLUNAS_LISTA, { count: "exact" });
          const { data, error, count } = await aplicaFiltrosServidor(consulta, filters, buscaServidor)
            .order(COLUNA_ORDENACAO[sortBy], { ascending: sortDir === "asc", nullsFirst: false })
            .order("id", { ascending: true })
            .range(inicio, inicio + itemsPerPage - 1);
          if (error) throw error;
          return { linhas: (data ?? []).map(mapeiaEmpresa), total: count ?? 0 };
        },
    staleTime: 15_000,
    enabled: isDemoMode || !!activeOrgId,
    placeholderData: keepPreviousData,
  });

  const paginatedItems = useMemo(() => pagina?.linhas ?? [], [pagina]);
  const totalFiltrado = pagina?.total ?? 0;
  const totalGeral = facetas?.total ?? totalFiltrado;

  const toggleSet = <T extends string>(set: Set<T>, value: T): Set<T> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value); else next.add(value);
    return next;
  };

  const totalPages = Math.max(1, Math.ceil(totalFiltrado / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  // Depois de filtrar, a pagina atual pode nao existir mais.
  if (currentPage > totalPages) setCurrentPage(totalPages);

  const totalActiveFilters = filters.selectedSectors.size + filters.selectedLocations.size + filters.selectedSources.size + filters.selectedStatus.size + filters.selectedScores.size + (filters.selectedStages?.size ?? 0) + (filters.onlyFavorites ? 1 : 0) + (filters.onlyWithoutCnpj ? 1 : 0);
<<<<<<< HEAD
=======

  // E101: no modo demonstração a contagem sai das linhas carregadas; no modo
  // real, `pagina.total` é o total da organização (90 em 2026-12-29) e a tela
  // não carrega a base inteira para contar CNPJ nulo.
  const totalSemCnpj = useMemo(() => {
    if (facetas && typeof (facetas as { semCnpj?: number }).semCnpj === "number") return (facetas as { semCnpj?: number }).semCnpj;
    if (isDemoMode) return DEMO_COMPANIES_FULL.filter((c) => semCnpj((c as unknown as Company).cnpj)).length;
    return undefined;
  }, [facetas, isDemoMode]);
>>>>>>> refs/tmp/pr825

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      let linhas: Company[];
      if (isDemoMode) {
        linhas = filtraEmMemoria(DEMO_COMPANIES_FULL as unknown as Company[], filters, buscaServidor, sortBy, sortDir);
      } else {
        // A exportação leva TODOS os registros filtrados, não só a página —
        // em lotes, porque o servidor corta resposta grande sem avisar.
        linhas = [];
        for (let lote = 0; lote < MAX_LOTES_EXPORTACAO; lote++) {
          const de = lote * LOTE_EXPORTACAO;
          const consulta = db.from("companies").select(COLUNAS_LISTA);
          const { data, error } = await aplicaFiltrosServidor(consulta, filters, buscaServidor)
            .order(COLUNA_ORDENACAO[sortBy], { ascending: sortDir === "asc", nullsFirst: false })
            .order("id", { ascending: true })
            .range(de, de + LOTE_EXPORTACAO - 1);
          if (error) throw error;
          const recebidas = data ?? [];
          linhas = linhas.concat(recebidas.map(mapeiaEmpresa));
          if (recebidas.length < LOTE_EXPORTACAO) break;
        }
      }
      if (linhas.length === 0) { toast({ title: "Nada para exportar", variant: "destructive" }); return; }
      const { downloadCSV } = await import("@/lib/exportCSV");
      downloadCSV(linhas.map((c) => ({ Nome: c.name, Setor: c.sector, Localização: c.location, "Score IPC": c.ipcScore, Fonte: c.source, Email: c.email ?? "", Telefone: c.phone ?? "", Website: c.website ?? "", Funcionários: c.employees, Receita: c.revenue, Status: c.enriched ? "Enriquecido" : "Pendente", Favorito: c.starred ? "Sim" : "Não" })), `empresas_${new Date().toISOString().split("T")[0]}.csv`);
      toast({ title: "Exportação concluída", description: `${linhas.length} empresas exportadas.` });
    } catch { toast({ title: "Erro na exportação", variant: "destructive" }); }
    finally { setIsExporting(false); }
  }, [isDemoMode, filters, buscaServidor, sortBy, sortDir, toast]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(col); setSortDir("desc"); }
  };

  const guardOrg = useCallback((company: Company, action: "editar" | "excluir" | "abrir"): boolean => {
    // Em demo mode os registros não têm organization_id real; libera.
    if (isDemoMode) return true;
    // Se a app ainda não carregou a org ativa, bloqueia por segurança.
    if (!getActiveOrgId()) {
      toast({
        title: "Organização não carregada",
        description: "Aguarde a organização ativa carregar antes de continuar.",
        variant: "destructive",
      });
      return false;
    }
    if (!ensureSameOrg(company)) {
      toast({
        title: "Acesso negado",
        description: `Não é possível ${action} um registro de outra organização.`,
        variant: "destructive",
      });
      return false;
    }
    return true;
  }, [isDemoMode, toast]);

  const openCompany = (company: Company) => {
    if (!guardOrg(company, "abrir")) return;
    setSelectedCompany(company);
    setModalOpen(true);
  };

  // A-090: ao escolher uma empresa na paleta de comandos (Ctrl+K), a tela
  // abria sem abrir a empresa. A linha pode estar fora da página atual, então
  // vem pelo id — no modo demonstração, da lista local.
  useAcaoDeAtalho("companies", "abrir", async (dados) => {
    const id = typeof dados?.id === "string" ? dados.id : null;
    if (!id) return;
    if (isDemoMode) {
      const local = (DEMO_COMPANIES_FULL as unknown as Company[]).find((c) => c.id === id);
      if (local) openCompany(local);
      return;
    }
    const { data, error } = await db.from("companies").select(COLUNAS_LISTA).eq("id", id).maybeSingle();
    if (error || !data) {
      toast({
        title: "Empresa não encontrada",
        description: mensagemDeErro(error, "A empresa pode ter sido removida."),
        variant: "destructive",
      });
      return;
    }
    openCompany(mapeiaEmpresa(data as unknown as EmpresaDb));
  });

  const openEdit = (company: Company) => {
    if (!guardOrg(company, "editar")) return;
    setEditCompany(company);
    setEditOpen(true);
  };

  const requestDelete = (company: Company) => {
    if (!guardOrg(company, "excluir")) return;
    setDeleteTarget(company);
  };

  const handleSingleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const { data, error } = await db
        .from("companies")
        .delete()
        .eq("id", deleteTarget.id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Sem permissão para excluir esta empresa.");
      toast({ title: "Empresa removida", description: `"${deleteTarget.name}" foi removida.` });
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
      queryClient.invalidateQueries({ queryKey: ["companies-facets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch (err) {
      registrarDiagnostico(`Falha ao excluir empresa ${deleteTarget.id}`, err);
      // Erros do PostgREST são objetos simples (`{ message }`), não `Error`.
      const motivo = typeof (err as { message?: unknown })?.message === "string"
        ? (err as { message: string }).message
        : String(err ?? "");
      toast({
        title: "Erro ao remover",
        description: /permission|policy|row-level security/i.test(motivo)
          ? "Sem permissão para excluir esta empresa."
          : "Não foi possível excluir a empresa agora. Tente novamente.",
        variant: "destructive",
      });
    }
    finally { setIsDeleting(false); setDeleteTarget(null); }
  }, [deleteTarget, toast, queryClient]);

  const toggleSelectId = (id: string) => setSelectedIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const toggleSelectAll = () => { if (selectedIds.size === paginatedItems.length) setSelectedIds(new Set()); else setSelectedIds(new Set(paginatedItems.map((c) => c.id))); };

  const confirmRef = useRef(useConfirm());
  const handleBulkDelete = useCallback(async () => {
    if (selectedIds.size === 0) return;
    const ok = await confirmRef.current({
      title: `Excluir ${selectedIds.size} empresa(s)?`,
      description: `As ${selectedIds.size} empresas selecionadas serão removidas permanentemente.`,
      confirmLabel: `Excluir ${selectedIds.size}`,
      variant: "destructive",
    });
    if (!ok) return;
    setIsBulkDeleting(true);
    try {
      const { data, error } = await db
        .from("companies")
        .delete()
        .in("id", Array.from(selectedIds))
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Sem permissão para excluir as empresas selecionadas.");
      toast({ title: "Empresas removidas", description: `${selectedIds.size} removida(s).` });
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
      queryClient.invalidateQueries({ queryKey: ["companies-facets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch { toast({ title: "Erro ao remover", variant: "destructive" }); }
    finally { setIsBulkDeleting(false); }
  }, [selectedIds, toast, queryClient]);

  /**
   * A-113 — antes este botão só gravava `enriched = true` e dizia "Empresas
   * enriquecidas", sem chamar provedor nenhum: inflava o indicador de
   * enriquecimento e o funil do painel. Agora consulta o CNPJ de cada empresa
   * selecionada no provedor (`cnpj-enrich`), grava só o que voltou e marca
   * `enriched` apenas quando o provedor respondeu. Empresa sem CNPJ não é
   * marcada. A gravação leva `version` (A-119): edição simultânea não é
   * sobrescrita em silêncio.
   */
  const handleBulkEnrich = useCallback(async () => {
    if (selectedIds.size === 0) return;
    if (isDemoMode) {
      toast({
        title: "Modo demonstração",
        description: "O enriquecimento por CNPJ não roda com dados de exemplo.",
      });
      return;
    }
    const ids = Array.from(selectedIds);
    setIsBulkEnriching(true);
    setProgressoEnriquecimento({ feitas: 0, total: ids.length });
    try {
      const { data: linhas, error } = await db
        .from("companies")
        .select("id, cnpj, sector, location, email, phone, employees, version")
        .in("id", ids);
      if (error) throw error;

      const alvos = (linhas ?? []) as unknown as EmpresaParaEnriquecer[];
      let enriquecidas = 0;
      let semCnpj = 0;
      let semRetorno = 0;
      let naoGravadas = 0;

      for (const [indice, alvo] of alvos.entries()) {
        setProgressoEnriquecimento({ feitas: indice, total: alvos.length });
        if (!alvo.cnpj) { semCnpj += 1; continue; }
        const resultado = await enrichCnpj(alvo.cnpj);
        if (!resultado) { semRetorno += 1; continue; }
        const patch = camposDoEnriquecimento(alvo, resultado);
        const { data: gravado, error: erroUpdate } = await db
          .from("companies")
          .update({
            ...patch,
            enriched: true,
            ...(typeof alvo.version === "number" ? { version: alvo.version } : {}),
          })
          .eq("id", alvo.id)
          .select("id");
        if (erroUpdate || !gravado?.length) { naoGravadas += 1; continue; }
        enriquecidas += 1;
      }
      setProgressoEnriquecimento({ feitas: alvos.length, total: alvos.length });

      const detalhes = [
        `${enriquecidas} enriquecida(s)`,
        semCnpj ? `${semCnpj} sem CNPJ cadastrado` : null,
        semRetorno ? `${semRetorno} sem retorno do provedor` : null,
        naoGravadas ? `${naoGravadas} alterada(s) por outra pessoa` : null,
      ].filter(Boolean).join(" · ");
      toast({
        title: enriquecidas > 0 ? "Enriquecimento concluído" : "Nada foi enriquecido",
        description: detalhes,
        variant: enriquecidas > 0 ? undefined : "destructive",
      });
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
      queryClient.invalidateQueries({ queryKey: ["companies-facets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch { toast({ title: "Erro ao enriquecer", variant: "destructive" }); }
    finally {
      setIsBulkEnriching(false);
      setProgressoEnriquecimento(null);
    }
  }, [selectedIds, isDemoMode, enrichCnpj, toast, queryClient]);

  const handleToggleStar = useCallback(async (id: string, starred: boolean) => {
    const company = paginatedItems.find((c) => c.id === id);
    if (!company) return;
    queryClient.setQueryData<PaginaEmpresas>(chaveLista, (old) =>
      old ? { ...old, linhas: old.linhas.map((c) => (c.id === id ? { ...c, starred } : c)) } : old);
    toast({ title: starred ? "⭐ Empresa favoritada" : "Favorito removido", description: `"${company.name}"` });
    const { data, error } = await db
      .from("companies")
      .update({ starred, version: company.version })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) {
      // Zero linhas sem erro tambem e conflito: a versao enviada nao casou com a do banco.
      const conflito = !error || error.code === "PGRST116" || error.message?.includes("0 rows");
      toast({
        title: conflito ? "Conflito detectado" : "Erro ao favoritar",
        description: conflito
          ? "O registro foi alterado por outro usuário. Recarregando..."
          : "Não foi possível salvar o favorito agora. Tente novamente.",
        variant: "destructive",
      });
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
    }
  }, [paginatedItems, chaveLista, queryClient, toast]);

  const activeFilterChips: { label: string; onRemove: () => void }[] = [];
  filters.selectedSectors.forEach((v) => activeFilterChips.push({ label: v, onRemove: () => setFilters((f) => ({ ...f, selectedSectors: toggleSet(f.selectedSectors, v) })) }));
  filters.selectedLocations.forEach((v) => activeFilterChips.push({ label: v, onRemove: () => setFilters((f) => ({ ...f, selectedLocations: toggleSet(f.selectedLocations, v) })) }));
  filters.selectedSources.forEach((v) => activeFilterChips.push({ label: `Fonte: ${v}`, onRemove: () => setFilters((f) => ({ ...f, selectedSources: toggleSet(f.selectedSources, v) })) }));
  filters.selectedStatus.forEach((v) => activeFilterChips.push({ label: v === "enriched" ? "Enriquecido" : "Pendente", onRemove: () => setFilters((f) => ({ ...f, selectedStatus: toggleSet(f.selectedStatus, v) })) }));
  if (filters.onlyFavorites) activeFilterChips.push({ label: "Somente favoritos", onRemove: () => setFilters((f) => ({ ...f, onlyFavorites: false })) });
  if (filters.onlyWithoutCnpj) activeFilterChips.push({ label: "Sem CNPJ", onRemove: () => setFilters((f) => ({ ...f, onlyWithoutCnpj: false })) });
  filters.selectedScores.forEach((v) => activeFilterChips.push({ label: `Score ${v}`, onRemove: () => setFilters((f) => ({ ...f, selectedScores: toggleSet(f.selectedScores, v) })) }));
  filters.selectedStages?.forEach((v) => activeFilterChips.push({ label: `Estágio: ${lifecycleLabel(v)}`, onRemove: () => setFilters((f) => ({ ...f, selectedStages: toggleSet(f.selectedStages ?? new Set<string>(), v) })) }));

  if (isLoading) return <ViewSkeleton />;
  if (companiesError) return <DataError message={companiesError.message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Empresas Identificadas</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {totalFiltrado} de {totalGeral} empresas
            {totalActiveFilters > 0 && ` — ${totalActiveFilters} filtro${totalActiveFilters > 1 ? "s" : ""} ativo${totalActiveFilters > 1 ? "s" : ""}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <>
              <span className="text-xs text-muted-foreground">{selectedIds.size} selecionada(s)</span>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={handleBulkEnrich}
                disabled={isBulkEnriching}
                aria-busy={isBulkEnriching}
              >
                {isBulkEnriching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {progressoEnriquecimento
                  ? `Enriquecendo ${progressoEnriquecimento.feitas}/${progressoEnriquecimento.total}`
                  : "Enriquecer"}
              </Button>
              {canDelete && (
                <Button variant="destructive" size="sm" className="gap-1.5 text-xs" onClick={handleBulkDelete} disabled={isBulkDeleting}>
                  {isBulkDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Remover
                </Button>
              )}
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedIds(new Set())}>Limpar seleção</Button>
            </>
          )}
          <Button variant="outline" className="gap-2 text-sm" onClick={handleExport} disabled={isExporting}>
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {isExporting ? "Exportando..." : "Exportar CSV"}
          </Button>
          {canCreate && <ImportCompaniesDialog />}
          {canCreate && <AddCompanyDialog />}
        </div>
      </div>

      <div className="flex gap-5 flex-col lg:flex-row">
        <CompanyFilters
          filters={filters}
          onSearchChange={(val) => setFilters((f) => ({ ...f, search: val }))}
          onToggleSector={(v) => setFilters((f) => ({ ...f, selectedSectors: toggleSet(f.selectedSectors, v) }))}
          onToggleLocation={(v) => setFilters((f) => ({ ...f, selectedLocations: toggleSet(f.selectedLocations, v) }))}
          onToggleSource={(v) => setFilters((f) => ({ ...f, selectedSources: toggleSet(f.selectedSources, v) }))}
          onToggleStatus={(v) => setFilters((f) => ({ ...f, selectedStatus: toggleSet(f.selectedStatus, v) }))}
          onToggleScore={(v) => setFilters((f) => ({ ...f, selectedScores: toggleSet(f.selectedScores, v as ScoreRange) }))}
          onToggleStage={(v) => setFilters((f) => ({ ...f, selectedStages: toggleSet(f.selectedStages ?? new Set<string>(), v) }))}
          onToggleFavorites={() => setFilters((f) => ({ ...f, onlyFavorites: !f.onlyFavorites }))}
          onToggleWithoutCnpj={() => setFilters((f) => ({ ...f, onlyWithoutCnpj: !f.onlyWithoutCnpj }))}
<<<<<<< HEAD
=======
          totalSemCnpj={totalSemCnpj}
>>>>>>> refs/tmp/pr825
          onClearAll={resetFilters}
          contagens={facetas}
        />

        <div className="flex-1 space-y-3">
          <LifecycleFunnel
            contagens={facetas?.estagios}
            selected={filters.selectedStages}
            onToggle={(v) => setFilters((f) => ({ ...f, selectedStages: toggleSet(f.selectedStages ?? new Set<string>(), v) }))}
          />
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {activeFilterChips.map((chip, i) => (
                <Badge key={i} variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30 gap-1 cursor-pointer hover:bg-primary/20 transition-colors" onClick={chip.onRemove}>
                  {chip.label} <X className="h-2.5 w-2.5" />
                </Badge>
              ))}
              <button onClick={resetFilters} className="text-[10px] text-muted-foreground hover:text-foreground px-2">Limpar tudo</button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              {totalFiltrado} resultado{totalFiltrado !== 1 ? "s" : ""}
              {isFetching && <Loader2 className="h-3 w-3 animate-spin" aria-label="Atualizando" />}
            </span>
            <div className="flex gap-1">
              {(["score", "name", "sector"] as const).map((col) => (
                <button key={col} onClick={() => toggleSort(col)} className={`text-[10px] px-2 py-1 rounded transition-colors ${sortBy === col ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                  {col === "score" ? "Score" : col === "name" ? "Nome" : "Setor"}
                  {sortBy === col && (sortDir === "desc" ? " ↓" : " ↑")}
                </button>
              ))}
            </div>
          </div>

          <div className="glass rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="p-3 w-8" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={paginatedItems.length > 0 && selectedIds.size === paginatedItems.length} onCheckedChange={toggleSelectAll} className="h-4 w-4" />
                    </th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium w-8"></th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium">Empresa</th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden md:table-cell">Setor</th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden lg:table-cell">Localização</th>
                    <th className="text-left p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden xl:table-cell">Fonte</th>
                    <th className="text-center p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden md:table-cell">
                      <Tooltip><TooltipTrigger asChild><span className="inline-flex items-center gap-1 cursor-help">Estágio <HelpCircle className="h-3 w-3 text-muted-foreground" /></span></TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[220px] text-xs"><p className="font-semibold mb-1">Ciclo de vida</p><p className="text-muted-foreground">Derivado automaticamente da nota IPC, da resposta de campanha e dos negócios fechados.</p></TooltipContent>
                      </Tooltip>
                    </th>
                    <th className="text-center p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium">
                      <Tooltip><TooltipTrigger asChild><span className="inline-flex items-center gap-1 cursor-help">Score <HelpCircle className="h-3 w-3 text-muted-foreground" /></span></TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[220px] text-xs"><p className="font-semibold mb-1">Score IPC</p><p className="text-muted-foreground">90+ Excelente · 75-89 Bom · 60-74 Médio · &lt;60 Baixo.</p></TooltipContent>
                      </Tooltip>
                    </th>
                    <th className="text-center p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium hidden sm:table-cell">Status</th>
                    <th className="text-right p-3 text-xs text-muted-foreground uppercase tracking-wider font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {paginatedItems.map((company, i) => (
                    <CompanyTableRow
                      key={company.id}
                      company={company}
                      index={i}
                      isSelected={selectedIds.has(company.id)}
                      searchQuery={filters.search}
                      onSelect={() => toggleSelectId(company.id)}
                      onToggleStar={handleToggleStar}
                      onOpen={openCompany}
                      onEdit={openEdit}
                      onDelete={requestDelete}
                      canDelete={canDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {totalFiltrado === 0 && (
              <EmptyState icon={Building2} title="Nenhuma empresa encontrada" description="Tente ajustar os filtros." actionLabel="Limpar filtros" onAction={resetFilters} />
            )}

            {totalFiltrado > 0 && (
              <CompanyPagination currentPage={safePage} totalPages={totalPages} totalItems={totalFiltrado} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} />
            )}
          </div>
        </div>
      </div>

      <CompanyDetailModal
        company={selectedCompany}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onEditarEmpresa={() => {
          setEditCompany(selectedCompany);
          setEditOpen(true);
          setModalOpen(false);
        }}
        demoIndex={selectedCompany ? Math.max(0, DEMO_COMPANIES_FULL.findIndex((c) => c.id === selectedCompany.id)) : 0}
      />
      <EditCompanyDialog company={editCompany} open={editOpen} onOpenChange={setEditOpen} />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir empresa</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir <strong>"{deleteTarget?.name}"</strong>?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleSingleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

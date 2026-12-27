import { useState, useMemo, forwardRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
<<<<<<< HEAD
import { Tag, Search, MapPin, Filter, X, ChevronDown, ChevronUp, Star, GitBranch, Building } from "lucide-react";
=======
import { Tag, Search, MapPin, Filter, X, ChevronDown, ChevronUp, Star, GitBranch, Building2 } from "lucide-react";
>>>>>>> 6b096c625 (feat(empresas): filtro "Sem CNPJ" com contagem exata (E101 / G02-D8))
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { getScoreRange, getCity, LIFECYCLE_STAGES, type ScoreRange, type FacetItem } from "./company-filters-utils";
import { comoFacetas, type ContagensDeEmpresas } from "@/lib/companyFacets";

const FacetGroup = forwardRef<HTMLDivElement, {
  title: string;
  items: FacetItem[];
  selected: Set<string>;
  onToggle: (value: string) => void;
  icon?: React.ReactNode;
}>(({ title, items, selected, onToggle, icon }, ref) => {
  const [expanded, setExpanded] = useState(true);
  const hasSelection = selected.size > 0;

  return (
    <div ref={ref}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between py-2 text-xs font-medium uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
      >
        <span className="flex items-center gap-1.5">
          {icon}
          {title}
          {hasSelection && (
            <span className="text-[9px] bg-primary/20 text-primary rounded-full px-1.5 py-0.5 font-bold normal-case tracking-normal">
              {selected.size}
            </span>
          )}
        </span>
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-0.5 pb-3">
              {items.map((item, i) => {
                const isSelected = selected.has(item.value);
                return (
                  <motion.button
                    key={item.value}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.2 }}
                    onClick={() => onToggle(item.value)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-all ${
                      isSelected
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <motion.div
                        animate={isSelected ? { scale: [1, 1.2, 1], backgroundColor: "hsl(var(--primary))" } : { scale: 1 }}
                        transition={{ duration: 0.2 }}
                        className={`h-3 w-3 rounded border transition-colors flex items-center justify-center ${
                          isSelected ? "bg-primary border-primary" : "border-muted-foreground/30"
                        }`}
                      >
                        {isSelected && <span className="text-[8px] text-primary-foreground font-bold">✓</span>}
                      </motion.div>
                      {item.label}
                    </span>
                    <span className={`font-mono text-[10px] ${isSelected ? "text-primary" : "text-muted-foreground"}`}>
                      {item.count}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

FacetGroup.displayName = "FacetGroup";

export interface CompanyFiltersState {
  search: string;
  /**
   * Item 52 (reverificacao 2026-12-05): a lista deixa favoritar (estrela), mas
   * nao havia como ver so os favoritos. Opcional para que um filtro salvo antes
   * desta mudanca continue valendo.
   */
  onlyFavorites?: boolean;
  /**
   * E101 / G02-D8: empresa sem CNPJ não entra na rotina de reenriquecimento
   * (ela exige 14 dígitos). Sem esta lista, essas empresas ficavam esquecidas
   * porque ninguém via quais eram.
   */
  onlyMissingCnpj?: boolean;
  selectedSectors: Set<string>;
  selectedLocations: Set<string>;
  selectedSources: Set<string>;
  selectedStatus: Set<string>;
  selectedScores: Set<ScoreRange>;
  /** Item 29: estagio do ciclo de vida (lead, mql, sql…). */
  selectedStages?: Set<string>;
  /**
   * E101 (G02-D8): empresa sem CNPJ de 14 digitos nao entra na rodizio de
   * carteira nem no enriquecimento do CNPJ. Este filtro existe para a lista
   * dessas empresas ser encontrável - sem ele, "sem CNPJ" só se descobre
   * abrindo ficha por ficha. Opcional para que filtro salvo antes continue
   * valendo.
   */
  onlyWithoutCnpj?: boolean;
}

interface CompanyFiltersProps {
  filters: CompanyFiltersState;
  onSearchChange: (val: string) => void;
  onToggleSector: (val: string) => void;
  onToggleLocation: (val: string) => void;
  onToggleSource: (val: string) => void;
  onToggleStatus: (val: string) => void;
  onToggleScore: (val: string) => void;
  onClearAll: () => void;
  companies?: { sector: string; location: string; source: string; enriched: boolean; ipcScore: number; lifecycleStage?: string | null; cnpj?: string | null }[];
  /**
   * A-106: contagens exatas vindas do banco. Quando vêm, mandam nelas; sem elas
   * (modo demonstração e testes) as contagens saem das linhas de `companies`.
   */
  contagens?: ContagensDeEmpresas;
  /** Item 29: ver so um estagio do ciclo de vida. */
  onToggleStage?: (val: string) => void;
  /** Item 52: ver so os favoritos. */
  onToggleFavorites?: () => void;
<<<<<<< HEAD
  /** E101: ver so as empresas sem CNPJ (as que a rotina nao reenfileira). */
=======
  /** E101: ver so as empresas sem CNPJ. */
<<<<<<< HEAD
>>>>>>> 6b096c625 (feat(empresas): filtro "Sem CNPJ" com contagem exata (E101 / G02-D8))
  onToggleMissingCnpj?: () => void;
=======
  onToggleWithoutCnpj?: () => void;
>>>>>>> 8c94d7d25 (feat(empresas): merge da E101 com a #783 - mantem a contagem exata da RPC)
}

export const CompanyFilters = ({
  filters,
  onSearchChange,
  onToggleSector,
  onToggleLocation,
  onToggleSource,
  onToggleStatus,
  onToggleScore,
  onClearAll,
  companies = [],
  contagens,
  onToggleStage,
  onToggleFavorites,
  onToggleWithoutCnpj,
}: CompanyFiltersProps) => {
  const isMobile = useIsMobile();
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const totalActiveFilters =
    filters.selectedSectors.size +
    filters.selectedLocations.size +
    filters.selectedSources.size +
    filters.selectedStatus.size +
    filters.selectedScores.size +
    (filters.selectedStages?.size ?? 0) +
    (filters.onlyWithoutCnpj ? 1 : 0);

  const sectorFacets: FacetItem[] = useMemo(() => {
    if (contagens) return comoFacetas(contagens.setores);
    const map = new Map<string, number>();
    companies.forEach((c) => map.set(c.sector, (map.get(c.sector) || 0) + 1));
    return Array.from(map.entries()).map(([value, count]) => ({ value, label: value, count })).sort((a, b) => b.count - a.count);
  }, [companies, contagens]);

  const locationFacets: FacetItem[] = useMemo(() => {
    if (contagens) return comoFacetas(contagens.cidades);
    const map = new Map<string, number>();
    companies.forEach((c) => { const city = getCity(c.location); map.set(city, (map.get(city) || 0) + 1); });
    return Array.from(map.entries()).map(([value, count]) => ({ value, label: value, count })).sort((a, b) => b.count - a.count);
  }, [companies, contagens]);

  const sourceFacets: FacetItem[] = useMemo(() => {
    if (contagens) return comoFacetas(contagens.fontes);
    const map = new Map<string, number>();
    companies.forEach((c) => map.set(c.source, (map.get(c.source) || 0) + 1));
    return Array.from(map.entries()).map(([value, count]) => ({ value, label: value, count })).sort((a, b) => b.count - a.count);
  }, [companies, contagens]);

  const statusFacets: FacetItem[] = useMemo(() => {
    const enriched = contagens ? contagens.enriquecidas : companies.filter((c) => c.enriched).length;
    const total = contagens ? contagens.total : companies.length;
    return [
      { value: "enriched", label: "Enriquecido", count: enriched },
      { value: "pending", label: "Pendente", count: total - enriched },
    ];
  }, [companies, contagens]);

  const scoreFacets: FacetItem[] = useMemo(() => {
    const ranges: { value: ScoreRange; label: string }[] = [
      { value: "90+", label: "90+ Excelente" },
      { value: "75-89", label: "75-89 Bom" },
      { value: "60-74", label: "60-74 Médio" },
      { value: "<60", label: "<60 Baixo" },
    ];
    return ranges.map((r) => ({
      ...r,
      count: contagens
        ? contagens.faixas[r.value] ?? 0
        : companies.filter((c) => getScoreRange(c.ipcScore) === r.value).length,
    }));
  }, [companies, contagens]);

  const stageFacets: FacetItem[] = useMemo(() => {
    const map = new Map<string, number>();
    if (contagens) {
      contagens.estagios.forEach((e) => map.set(e.valor, e.total));
    } else {
      companies.forEach((c) => {
        const chave = c.lifecycleStage ?? "lead";
        map.set(chave, (map.get(chave) || 0) + 1);
      });
    }
    return LIFECYCLE_STAGES.filter((s) => map.has(s.value)).map((s) => ({
      value: s.value,
      label: s.label,
      count: map.get(s.value) ?? 0,
    }));
  }, [companies, contagens]);

  const filterContent = (
    <>
      <div className="relative mb-3 group">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors duration-200" />
        <Input
          placeholder="Buscar empresas..."
          className="pl-8 h-8 text-xs transition-all duration-200 focus:ring-2 focus:ring-primary/20 focus:border-primary/40 focus:shadow-[0_0_12px_hsl(var(--primary)/0.1)]"
          value={filters.search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {filters.search && (
          <button
            onClick={() => onSearchChange("")}
            aria-label="Limpar a busca"
            title="Limpar a busca"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-muted flex items-center justify-center hover:bg-destructive/20 transition-colors"
          >
            <X className="h-2.5 w-2.5 text-muted-foreground" />
          </button>
        )}
      </div>

      <div className="divide-y divide-border/20">
        <FacetGroup title="Setor" icon={<Tag className="h-3 w-3" />} items={sectorFacets} selected={filters.selectedSectors} onToggle={onToggleSector} />
        {onToggleStage && stageFacets.length > 0 && (
          <FacetGroup
            title="Ciclo de vida"
            icon={<GitBranch className="h-3 w-3" />}
            items={stageFacets}
            selected={filters.selectedStages ?? new Set<string>()}
            onToggle={onToggleStage}
          />
        )}
        <FacetGroup title="Score IPC" items={scoreFacets} selected={filters.selectedScores as Set<string>} onToggle={onToggleScore} />
        <FacetGroup title="Localização" icon={<MapPin className="h-3 w-3" />} items={locationFacets} selected={filters.selectedLocations} onToggle={onToggleLocation} />
        <FacetGroup title="Status" items={statusFacets} selected={filters.selectedStatus} onToggle={onToggleStatus} />
        {onToggleFavorites && (
          <button
            type="button"
            onClick={onToggleFavorites}
            aria-pressed={filters.onlyFavorites === true}
            className={`w-full flex items-center justify-between py-2 text-xs transition-colors ${
              filters.onlyFavorites ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Star className={`h-3 w-3 ${filters.onlyFavorites ? "fill-current" : ""}`} />
              Somente favoritos
            </span>
            {filters.onlyFavorites && (
              <span className="text-[9px] bg-primary/20 text-primary rounded-full px-1.5 py-0.5 font-bold">1</span>
            )}
          </button>
        )}
<<<<<<< HEAD
=======
        {/* E101: lista de trabalho para completar o CNPJ. Sem este atalho a
            empresa fica fora do rodizio de carteira sem ninguem notar. */}
<<<<<<< HEAD
>>>>>>> 6b096c625 (feat(empresas): filtro "Sem CNPJ" com contagem exata (E101 / G02-D8))
        {onToggleMissingCnpj && (
=======
        {onToggleWithoutCnpj && (
>>>>>>> 8c94d7d25 (feat(empresas): merge da E101 com a #783 - mantem a contagem exata da RPC)
          <button
            type="button"
            onClick={onToggleWithoutCnpj}
            aria-pressed={filters.onlyWithoutCnpj === true}
            className={`w-full flex items-center justify-between py-2 text-xs transition-colors ${
              filters.onlyWithoutCnpj ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-1.5">
<<<<<<< HEAD
              <Building className="h-3 w-3" />
              Empresas sem CNPJ
            </span>
            {filters.onlyMissingCnpj && (
              <span className="text-[9px] bg-primary/20 text-primary rounded-full px-1.5 py-0.5 font-bold">1</span>
            )}
=======
              <Building2 className="h-3 w-3" />
              Sem CNPJ
            </span>
            <span className="text-[9px] text-muted-foreground">
              {contagens?.semCnpj ?? companies.filter((c) => !c.cnpj).length}
            </span>
>>>>>>> 6b096c625 (feat(empresas): filtro "Sem CNPJ" com contagem exata (E101 / G02-D8))
          </button>
        )}
        <FacetGroup title="Fonte" items={sourceFacets} selected={filters.selectedSources} onToggle={onToggleSource} />
      </div>
    </>
  );

  return (
    <div className="lg:w-60 flex-shrink-0">
      <div className="glass rounded-lg p-4 space-y-1 sticky top-20">
        <div className="flex items-center justify-between mb-3">
          <button
            className="text-xs font-semibold text-foreground flex items-center gap-1.5 lg:cursor-default"
            onClick={() => isMobile && setMobileExpanded(!mobileExpanded)}
          >
            <Filter className="h-3.5 w-3.5 text-primary" /> Filtros
            {totalActiveFilters > 0 && (
              <span className="text-[9px] bg-primary/20 text-primary rounded-full px-1.5 py-0.5 font-bold">
                {totalActiveFilters}
              </span>
            )}
            {isMobile && (
              mobileExpanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </button>
          {totalActiveFilters > 0 && (
            <button onClick={onClearAll} className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
              <X className="h-3 w-3" /> Limpar ({totalActiveFilters})
            </button>
          )}
        </div>

        {/* Desktop: always show. Mobile: collapsible */}
        <div className="hidden lg:block">
          {filterContent}
        </div>
        <AnimatePresence>
          {isMobile && mobileExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden lg:hidden"
            >
              {filterContent}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

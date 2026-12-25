import { Building2, MapPin, Tag, Star, Eye, Pencil, Trash2, MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";
import { SafeHTML } from "@/components/lux/SafeHTML";
import { EmailVerifyBadge } from "@/components/lux/lusha/EmailVerifyBadge";
import { getScoreTextClass, getScoreBgClass, lifecycleLabel, lifecycleBadgeClass, type LifecycleStage } from "@/components/lux/company-filters-utils";
import { SeloVisibilidade } from "@/components/lux/SeloVisibilidade";
import { tecladoComoBotao } from "@/lib/tecladoDeBotao";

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
  /** Gap A4: visibilidade do registro (private/team/org). Ausente = org. */
  visibility?: string | null;
  /** Item 29: estagio do ciclo de vida, derivado pelo banco. */
  lifecycleStage?: LifecycleStage;
}

const getScoreColor = (score: number) => getScoreTextClass(score);

const getScoreBg = (score: number) => getScoreBgClass(score, "simples");

export const HighlightText = ({ text, query }: { text: string; query: string }) => {
  if (!query || query.length < 2) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-primary/25 text-foreground rounded-sm px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
};

interface CompanyTableRowProps {
  company: Company;
  index: number;
  isSelected: boolean;
  searchQuery: string;
  onSelect: () => void;
  onToggleStar: (id: string, starred: boolean) => void;
  onOpen: (company: Company) => void;
  onEdit: (company: Company) => void;
  onDelete: (company: Company) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const CompanyTableRow = ({ company, index, isSelected, searchQuery, onSelect, onToggleStar, onOpen, onEdit, onDelete, canEdit = true, canDelete = true }: CompanyTableRowProps) => (
  <motion.tr
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay: index * 0.02 }}
    className={`hover:bg-secondary/20 transition-colors group cursor-pointer ${isSelected ? "bg-primary/5" : ""}`}
    onClick={() => onOpen(company)}
    role="button"
    tabIndex={0}
    aria-label={`Abrir ${company.name || "empresa"}`}
    onKeyDown={tecladoComoBotao(() => onOpen(company))}
  >
    <td className="p-3" onClick={(e) => e.stopPropagation()}>
      <Checkbox checked={isSelected} onCheckedChange={onSelect} className="h-4 w-4" />
    </td>
    <td className="p-3" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        // `h-7 w-7` igual aos outros icones de acao da linha: o alvo de clique
        // era a celula inteira, e um <button> sem tamanho encolheria para 16px.
        className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        aria-pressed={company.starred}
        aria-label={company.starred ? `Desfavoritar ${company.name}` : `Favoritar ${company.name}`}
        title={company.starred ? "Desfavoritar" : "Favoritar"}
        onClick={() => onToggleStar(company.id, !company.starred)}
      >
        <Star className={`h-4 w-4 cursor-pointer transition-all duration-200 hover:scale-125 ${company.starred ? "text-primary fill-primary" : "text-muted-foreground hover:text-primary/50"}`} aria-hidden="true" />
      </button>
    </td>
    <td className="p-3">
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded-md bg-secondary flex items-center justify-center flex-shrink-0">
          <Building2 className="h-4 w-4 text-primary" />
        </div>
        <div>
          <span className="font-medium text-foreground inline-flex items-center gap-1.5">
            {searchQuery.length >= 2 ? (
              <HighlightText text={company.name} query={searchQuery} />
            ) : (
              <SafeHTML as="span" content={company.name} />
            )}
            <SeloVisibilidade visibility={company.visibility} />
          </span>
          {company.email && (
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              {searchQuery.length >= 2 ? (
                <HighlightText text={company.email} query={searchQuery} />
              ) : (
                <SafeHTML as="span" content={company.email} />
              )}
              <span onClick={(e) => e.stopPropagation()}>
                <EmailVerifyBadge email={company.email} />
              </span>
            </p>
          )}
        </div>
      </div>
    </td>
    <td className="p-3 hidden md:table-cell">
      <Badge variant="outline" className="text-xs gap-1 bg-secondary/50">
        <Tag className="h-3 w-3" />
        {searchQuery.length >= 2 ? (
          <HighlightText text={company.sector} query={searchQuery} />
        ) : (
          <SafeHTML as="span" content={company.sector} />
        )}
      </Badge>
    </td>
    <td className="p-3 text-muted-foreground text-xs hidden lg:table-cell">
      <span className="flex items-center gap-1">
        <MapPin className="h-3 w-3" />
        {searchQuery.length >= 2 ? (
          <HighlightText text={company.location} query={searchQuery} />
        ) : (
          <SafeHTML as="span" content={company.location} />
        )}
      </span>
    </td>
    <td className="p-3 text-xs text-muted-foreground hidden xl:table-cell">{company.source}</td>
    <td className="p-3 text-center hidden md:table-cell">
      <Badge variant="outline" className={`text-[10px] ${lifecycleBadgeClass(company.lifecycleStage)}`}>
        {lifecycleLabel(company.lifecycleStage)}
      </Badge>
    </td>
    <td className="p-3 text-center">
      <span className={`inline-flex items-center justify-center h-8 w-8 rounded-lg font-mono font-bold text-sm ${getScoreColor(company.ipcScore)} ${getScoreBg(company.ipcScore)}`}>
        {company.ipcScore}
      </span>
    </td>
    <td className="p-3 text-center hidden sm:table-cell">
      {company.enriched ? (
        <Badge variant="outline" className="text-[10px] bg-success/10 text-success border-success/30">Enriquecido</Badge>
      ) : (
        <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground">Pendente</Badge>
      )}
    </td>
    <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
      <div className="hidden sm:flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Ver detalhes" aria-label={`Ver detalhes de ${company.name}`} onClick={() => onOpen(company)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        {canEdit && (
          <Button variant="ghost" size="icon" className="h-7 w-7" title="Editar" aria-label={`Editar ${company.name}`} onClick={() => onEdit(company)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" title="Excluir" aria-label={`Excluir ${company.name}`} onClick={() => onDelete(company)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="sm:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Ações de ${company.name}`}>
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onOpen(company)}>
              <Eye className="h-3.5 w-3.5 mr-2" /> Ver detalhes
            </DropdownMenuItem>
            {canEdit && (
              <DropdownMenuItem onClick={() => onEdit(company)}>
                <Pencil className="h-3.5 w-3.5 mr-2" /> Editar
              </DropdownMenuItem>
            )}
            {canDelete && (
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(company)}>
                <Trash2 className="h-3.5 w-3.5 mr-2" /> Excluir
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </td>
  </motion.tr>
);

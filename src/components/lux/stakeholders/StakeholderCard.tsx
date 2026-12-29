import { Mail, ExternalLink, Star, Check, Pencil, ChevronDown } from "lucide-react";
import { LinkedinIcon as Linkedin } from "@/components/lux/icons/LinkedinIcon";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { getSeniority, getScoreGradient, getInitials } from "./stakeholder-utils";
import { Flame, Snowflake, ThermometerSun } from "lucide-react";
import { tecladoComoBotao } from "@/lib/tecladoDeBotao";
import { ContactHistory } from "./ContactHistory";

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


interface LeadScore {
  score: number;
  tier: "hot" | "warm" | "cold";
}

interface StakeholderCardProps {
  stakeholder: Stakeholder;
  index: number;
  isExpanded: boolean;
  copiedEmail: string | null;
  onToggleExpand: () => void;
  onCopyEmail: (email: string) => void;
  /** Score calculado (cargo + canais + engajamento) — distinto do confidence_score de origem. */
  leadScore?: LeadScore;
  /** Abre a edição de contato/tags/anotações. Sem ele o botão não aparece. */
  onEdit?: (stakeholder: Stakeholder) => void;
  /** Histórico do contato (G02-B3), mostrado abaixo do cartão aberto. */
  historico?: React.ReactNode;
}

const TIER_BADGE: Record<LeadScore["tier"], { icon: React.ElementType; label: string; className: string }> = {
  hot: { icon: Flame, label: "Quente", className: "bg-destructive/10 text-destructive border-destructive/30" },
  warm: { icon: ThermometerSun, label: "Morno", className: "bg-warning/10 text-warning border-warning/30" },
  cold: { icon: Snowflake, label: "Frio", className: "bg-secondary/60 text-muted-foreground border-border/50" },
};

export const StakeholderCard = ({ stakeholder: s, index, isExpanded, copiedEmail, onToggleExpand, onCopyEmail, leadScore, onEdit, historico }: StakeholderCardProps) => {
  const sen = getSeniority(s.seniority);
  const score = s.confidence_score || 0;
  const tier = leadScore ? TIER_BADGE[leadScore.tier] : null;
  const TierIcon = tier?.icon;

  return (
    <motion.div
      layout
      data-stakeholder-id={s.id}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.03 }}
      className={cn(
        "glass rounded-xl p-4 hover:border-primary/30 transition-all group cursor-pointer relative overflow-hidden",
        isExpanded && "ring-1 ring-primary/40 border-primary/40",
      )}
      onClick={onToggleExpand}
      aria-expanded={isExpanded}
      role="button"
      tabIndex={0}
      aria-label={`${isExpanded ? "Recolher" : "Expandir"} contato ${s.full_name}`}
      onKeyDown={tecladoComoBotao(onToggleExpand)}
    >
      {/* Score bar at top */}
      <div className="absolute top-0 left-0 right-0 h-0.5">
        <div className={`h-full bg-gradient-to-r ${getScoreGradient(score)} transition-all`} style={{ width: `${score}%` }} />
      </div>

      <div className="flex items-start gap-3">
        <div className="relative flex-shrink-0">
          <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${getScoreGradient(score)} flex items-center justify-center text-sm font-bold text-background shadow-lg`}>
            {getInitials(s.full_name)}
          </div>
          {score >= 85 && (
            <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary flex items-center justify-center">
              <Star className="h-2.5 w-2.5 text-primary-foreground fill-primary-foreground" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm text-foreground truncate">{s.full_name}</h3>
          <p className="text-xs text-muted-foreground truncate mt-0.5">{s.role || "Cargo desconhecido"}</p>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <Badge variant="outline" className={`text-[9px] gap-0.5 py-0 ${sen.color}`}>
              {sen.label}
            </Badge>
            {s.department && (
              <Badge variant="outline" className="text-[9px] bg-secondary/50 py-0">{s.department}</Badge>
            )}
            {tier && TierIcon && (
              <Badge
                variant="outline"
                className={`text-[9px] gap-0.5 py-0 ${tier.className}`}
                title={`Lead score ${leadScore!.score}/100`}
              >
                <TierIcon className="h-2.5 w-2.5" />
                {tier.label} {leadScore!.score}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 flex flex-col items-center gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(s); }}
              className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
              aria-label={`Editar ${s.full_name}`}
              title="Editar contato"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
          <div className={`h-10 w-10 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold ${
            score >= 85 ? "border-success/50 text-success-text" :
            score >= 70 ? "border-primary/50 text-primary" :
            score >= 50 ? "border-warning/50 text-warning-text" :
            "border-destructive/50 text-destructive-text"
          }`}>
            {score}
          </div>
          <ChevronDown
            className={cn("h-4 w-4 text-muted-foreground transition-transform", isExpanded && "rotate-180")}
            aria-hidden
          />
        </div>
      </div>

      {/* Contact row */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/20">
        {s.email && (
          <button
            onClick={(e) => { e.stopPropagation(); onCopyEmail(s.email!); }}
            className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary transition-colors"
          >
            {copiedEmail === s.email ? <Check className="h-3 w-3 text-success" /> : <Mail className="h-3 w-3" />}
            <span className={isExpanded ? "break-all" : "truncate max-w-[120px]"}>{s.email}</span>
          </button>
        )}
        {s.linkedin_url && (
          <a href={s.linkedin_url} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 text-[10px] text-info-text hover:text-info-text transition-colors ml-auto">
            <Linkedin className="h-3 w-3" /> LinkedIn
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
        {!s.email && !s.linkedin_url && (
          <span className="text-[10px] text-muted-foreground italic">Sem dados de contato</span>
        )}
      </div>

      {s.tags && s.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {s.tags.map((tag, ti) => (
            <span key={ti} className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/5 text-primary/70 border border-primary/10">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* E100: o historico so entra na arvore quando o cartao esta aberto - a
          lista de contatos pode ter centenas de cartoes e cada gaveta monta
          proprio hook. Quem chama pode passar a gaveta pronta (`historico`);
          sem ela, o cartao monta a sua (uso em lista simples e testes). */}
      {isExpanded &&
        (historico ?? <ContactHistory stakeholderId={s.id} email={s.email} aberto={isExpanded} />)}
    </motion.div>
  );
};

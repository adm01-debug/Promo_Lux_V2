import { Badge } from "@/components/ui/badge";

// Badge de status do módulo Lusha. Extraído na R30 (split de LushaIntelligenceView).
// Fonte única de verdade para a semantização visual dos estados de enrichment/push.
export function StatusBadge({ status }: { status: string | null }) {
  const map: Record<string, { label: string; className: string }> = {
    pending: { label: "Pendente", className: "bg-warning/15 text-warning-text border-warning/30" },
    pending_enrichment: { label: "Pendente", className: "bg-warning/15 text-warning-text border-warning/30" },
    enriching: { label: "Enriquecendo…", className: "bg-warning/15 text-warning-text border-warning/30" },
    enriched: { label: "Enriquecido", className: "bg-success/15 text-success-text border-success/30" },
    // Registros antigos: o Bitrix saiu de cena, mas o historico gravado no
    // banco ainda traz estes status. O rotulo deixa claro que e legado.
    pushing_bitrix: { label: "Enviando ao CRM (antigo)...", className: "bg-primary/15 text-primary border-primary/30" },
    sent_to_bitrix: { label: "No CRM (registro antigo)", className: "bg-primary/15 text-primary border-primary/30" },
    bitrix_duplicate: { label: "Já existia no CRM (antigo)", className: "bg-muted text-muted-foreground border-border/50" },
    error_bitrix: { label: "Erro no CRM (registro antigo)", className: "bg-destructive/15 text-destructive border-destructive/30" },
    not_found: { label: "Sem dados", className: "bg-muted text-muted-foreground border-border/50" },
    error: { label: "Erro", className: "bg-destructive/15 text-destructive border-destructive/30" },
    error_auth: { label: "Erro", className: "bg-destructive/15 text-destructive border-destructive/30" },
    error_rate_limit: { label: "Erro", className: "bg-destructive/15 text-destructive border-destructive/30" },
    error_other: { label: "Erro", className: "bg-destructive/15 text-destructive border-destructive/30" },
  };
  const cfg = map[status ?? ""] ?? { label: status ?? "—", className: "bg-muted text-muted-foreground border-border/50" };
  return <Badge variant="outline" className={cfg.className}>{cfg.label}</Badge>;
}

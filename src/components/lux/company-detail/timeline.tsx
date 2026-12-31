import * as React from "react";
import { Database, Eye, Radar, Send, ShieldCheck, ShieldX, Star, UserMinus, Zap } from "lucide-react";

// Extraido do CompanyDetailModal (N15 do ADR 021): icone e cor por tipo de
// evento da linha do tempo, usados na aba "Timeline".
export const timelineIcons: Record<string, React.ReactNode> = {
  outreach: <Send className="h-3 w-3" />,
  engagement: <Eye className="h-3 w-3" />,
  enrichment: <Database className="h-3 w-3" />,
  qualification: <Star className="h-3 w-3" />,
  workflow: <Zap className="h-3 w-3" />,
  discovery: <Radar className="h-3 w-3" />,
  signal: <Radar className="h-3 w-3" />,
  // E100: consentimento e saida de lista tem icone proprio. Antes caiam no
  // padrao (radar), e a revogacao de LGPD parecia um sinal de compra.
  consent: <ShieldCheck className="h-3 w-3" />,
  "consent-gap": <ShieldX className="h-3 w-3" />,
  "opt-out": <UserMinus className="h-3 w-3" />,
};

export const timelineColors: Record<string, string> = {
  outreach: "bg-info/20 text-info-text border-info/30",
  engagement: "bg-success/20 text-success-text border-success/30",
  enrichment: "bg-primary/20 text-primary-text border-primary/30",
  qualification: "bg-primary/20 text-primary border-primary/30",
  workflow: "bg-warning/20 text-warning-text border-warning/30",
  discovery: "bg-primary/20 text-primary-text border-primary/30",
  signal: "bg-primary/20 text-primary-text border-primary/30",
  consent: "bg-success/20 text-success-text border-success/30",
  "consent-gap": "bg-destructive/20 text-destructive-text border-destructive/40",
  "opt-out": "bg-warning/20 text-warning-text border-warning/30",
};
